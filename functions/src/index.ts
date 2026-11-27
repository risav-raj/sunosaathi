import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as logger from 'firebase-functions/logger';

admin.initializeApp();

const db = admin.firestore();

// ============================================
// COMPLAINT MANAGEMENT FUNCTIONS
// ============================================

/**
 * Triggered when a new complaint is created
 * - Sends notification to admin
 * - Creates initial timeline entry
 * - Assigns to department based on category
 */
export const onComplaintCreated = functions.firestore
  .document('complaints/{complaintId}')
  .onCreate(async (snap, context) => {
    const complaint = snap.data();
    const complaintId = context.params.complaintId;

    logger.info('New complaint created', { complaintId, category: complaint.category });

    // Create timeline entry
    await snap.ref.collection('timeline').add({
      status: 'submitted',
      message: 'शिकायत प्राप्त हुई',
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      updatedBy: 'system',
    });

    // Assign department based on category
    const department = getDepartmentForCategory(complaint.category);
    await snap.ref.update({
      assignedDepartment: department,
      assignedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Send notification to admin users
    await notifyAdmins('नई शिकायत', `${complaint.category.name} श्रेणी में नई शिकायत प्राप्त हुई`, complaintId);

    // Send confirmation to user
    await sendUserNotification(complaint.userId, 'शिकायत दर्ज', 'आपकी शिकायत सफलतापूर्वक दर्ज हो गई है।', complaintId);

    return null;
  });

/**
 * Triggered when complaint status changes
 * - Updates timeline
 * - Notifies user
 * - Updates analytics
 */
export const onComplaintStatusChanged = functions.firestore
  .document('complaints/{complaintId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    const complaintId = context.params.complaintId;

    if (before.status === after.status) return null;

    logger.info('Complaint status changed', { complaintId, from: before.status, to: after.status });

    // Add timeline entry
    await change.after.ref.collection('timeline').add({
      status: after.status,
      message: getStatusMessage(after.status),
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      updatedBy: 'admin',
    });

    // Notify user
    await sendUserNotification(after.userId, 'स्थिति अद्यतन', `आपकी शिकायत की स्थिति: ${getStatusLabel(after.status)}`, complaintId);

    // Update analytics
    await updateAnalytics(after.category, after.status);

    return null;
  });

/**
 * Triggered when complaint is deleted (admin only)
 * - Cleanup related data
 */
export const onComplaintDeleted = functions.firestore
  .document('complaints/{complaintId}')
  .onDelete(async (snap, context) => {
    const complaintId = context.params.complaintId;
    logger.info('Complaint deleted', { complaintId });
    // Cleanup handled by security rules
    return null;
  });

// ============================================
// USER MANAGEMENT FUNCTIONS
// ============================================

/**
 * Creates user profile on first sign in
 */
export const onUserCreated = functions.auth.user().onCreate(async (user) => {
  logger.info('New user created', { uid: user.uid, email: user.email });

  await db.collection('users').doc(user.uid).set({
    uid: user.uid,
    email: user.email,
    displayName: user.displayName || 'नागरिक',
    phoneNumber: user.phoneNumber,
    photoURL: user.photoURL,
    preferredLanguage: 'hi',
    voiceEnabled: true,
    notificationsEnabled: true,
    demoMode: false,
    role: 'citizen',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    lastActiveAt: admin.firestore.FieldValue.serverTimestamp(),
    complaintCount: 0,
  });

  // Send welcome notification
  await sendUserNotification(user.uid, 'स्वागत है', 'सुनो साथी में आपका स्वागत है! अपनी पहली शिकायत दर्ज करने के लिए माइक बटन दबाएं।', null);

  return null;
});

/**
 * Updates last active timestamp
 */
export const updateUserActivity = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  await db.collection('users').doc(context.auth.uid).update({
    lastActiveAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { success: true };
});

// ============================================
// NOTIFICATION FUNCTIONS
// ============================================

/**
 * Sends push notification to user
 */
async function sendUserNotification(userId: string, title: string, body: string, complaintId: string | null) {
  try {
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) return;

    const userData = userDoc.data()!;
    if (!userData.notificationsEnabled) return;

    const fcmToken = userData.fcmToken;
    if (!fcmToken) return;

    const message: admin.messaging.Message = {
      token: fcmToken,
      notification: { title, body },
      data: {
        complaintId: complaintId || '',
        type: 'complaint_update',
      },
      android: {
        priority: 'high',
        notification: {
          icon: 'ic_notification',
          color: '#FF8C00',
          channelId: 'complaints',
        },
      },
    };

    await admin.messaging().send(message);
    logger.info('Notification sent', { userId, title });
  } catch (error) {
    logger.error('Failed to send notification', { userId, error });
  }
}

/**
 * Notifies all admin users
 */
async function notifyAdmins(title: string, body: string, complaintId: string) {
  try {
    const adminsSnapshot = await db.collection('users').where('role', '==', 'admin').get();

    const tokens = adminsSnapshot.docs
      .map(doc => doc.data().fcmToken)
      .filter(token => token);

    if (tokens.length === 0) return;

    const message: admin.messaging.MulticastMessage = {
      tokens,
      notification: { title, body },
      data: { complaintId, type: 'admin_alert' },
      android: {
        priority: 'high',
        notification: { icon: 'ic_notification', color: '#FF8C00', channelId: 'admin' },
      },
    };

    await admin.messaging().sendEachForMulticast(message);
    logger.info('Admin notifications sent', { count: tokens.length });
  } catch (error) {
    logger.error('Failed to notify admins', { error });
  }
}

// ============================================
// ANALYTICS FUNCTIONS
// ============================================

/**
 * Updates daily analytics counters
 */
async function updateAnalytics(category: string, status: string) {
  const today = new Date().toISOString().split('T')[0];
  const analyticsRef = db.collection('analytics').doc(`daily_${today}`);

  await db.runTransaction(async (transaction) => {
    const doc = await transaction.get(analyticsRef);
    const data = doc.exists ? doc.data()! : { date: today, categories: {}, statuses: {}, total: 0 };

    data.total = (data.total || 0) + 1;
    data.categories[category] = (data.categories[category] || 0) + 1;
    data.statuses[status] = (data.statuses[status] || 0) + 1;

    transaction.set(analyticsRef, data, { merge: true });
  });
}

/**
 * Scheduled function: Daily analytics rollup
 */
export const dailyAnalyticsRollup = functions.pubsub
  .schedule('0 1 * * *')
  .timeZone('Asia/Kolkata')
  .onRun(async () => {
    logger.info('Running daily analytics rollup');

    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const dailyRef = db.collection('analytics').doc(`daily_${yesterday}`);
    const dailyDoc = await dailyRef.get();

    if (!dailyDoc.exists) return null;

    const dailyData = dailyDoc.data()!;

    // Aggregate into weekly/monthly
    const weekKey = getWeekKey(yesterday);
    const monthKey = getMonthKey(yesterday);

    await Promise.all([
      aggregateAnalytics(`weekly_${weekKey}`, dailyData),
      aggregateAnalytics(`monthly_${monthKey}`, dailyData),
    ]);

    logger.info('Daily analytics rollup complete');
    return null;
  });

async function aggregateAnalytics(docId: string, dailyData: any) {
  const ref = db.collection('analytics').doc(docId);
  await db.runTransaction(async (transaction) => {
    const doc = await transaction.get(ref);
    const data = doc.exists ? doc.data()! : { period: docId, categories: {}, statuses: {}, total: 0, days: 0 };

    data.total = (data.total || 0) + (dailyData.total || 0);
    data.days = (data.days || 0) + 1;

    for (const [cat, count] of Object.entries(dailyData.categories || {})) {
      data.categories[cat] = (data.categories[cat] || 0) + (count as number);
    }
    for (const [status, count] of Object.entries(dailyData.statuses || {})) {
      data.statuses[status] = (data.statuses[status] || 0) + (count as number);
    }

    transaction.set(ref, data, { merge: true });
  });
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function getDepartmentForCategory(category: string): string {
  const departments: Record<string, string> = {
    'सड़क क्षति': 'लोक निर्माण विभाग',
    'स्ट्रीटलाइट खराबी': 'विद्युत विभाग',
    'पानी की समस्या': 'जल संसाधन विभाग',
    'कचरा संग्रह': 'नगर निगम',
  };
  return departments[category] || 'सामान्य प्रशासन';
}

function getStatusMessage(status: string): string {
  const messages: Record<string, string> = {
    'submitted': 'शिकायत प्राप्त हुई',
    'acknowledged': 'शिकायत स्वीकार की गई',
    'in_progress': 'कार्य प्रगति पर है',
    'resolved': 'शिकायत हल हो गई',
    'rejected': 'शिकायत अस्वीकार की गई',
  };
  return messages[status] || 'स्थिति अद्यतन';
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    'submitted': 'प्राप्त',
    'acknowledged': 'स्वीकृत',
    'in_progress': 'प्रगति पर',
    'resolved': 'हल',
    'rejected': 'अस्वीकृत',
  };
  return labels[status] || status;
}

function getWeekKey(dateStr: string): string {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const week = Math.ceil((date.getDate() + date.getDay()) / 7);
  return `${year}_W${week}`;
}

function getMonthKey(dateStr: string): string {
  return dateStr.substring(0, 7); // YYYY-MM
}

// ============================================
// HTTP CALLABLE FUNCTIONS FOR CLIENT
// ============================================

/**
 * Submit complaint from voice assistant
 */
export const submitComplaint = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { category, location, details, photos, language } = data;

  // Validation
  if (!category || !location || !details) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
  }

  const complaintRef = db.collection('complaints').doc();
  const complaintId = complaintRef.id;

  await complaintRef.set({
    complaintId,
    userId: context.auth.uid,
    category,
    location,
    details,
    photos: photos || [],
    status: 'submitted',
    language: language || 'hi',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    isDemo: context.auth.token.demo_mode === true,
  });

  // Update user complaint count
  await db.collection('users').doc(context.auth.uid).update({
    complaintCount: admin.firestore.FieldValue.increment(1),
  });

  return { complaintId, success: true };
});

/**
 * Get user's complaints with pagination
 */
export const getUserComplaints = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { status, limit = 20, lastDoc } = data;

  let query = db.collection('complaints')
    .where('userId', '==', context.auth.uid)
    .orderBy('createdAt', 'desc')
    .limit(limit);

  if (status) {
    query = query.where('status', '==', status);
  }

  if (lastDoc) {
    const lastSnapshot = await db.collection('complaints').doc(lastDoc).get();
    query = query.startAfter(lastSnapshot);
  }

  const snapshot = await query.get();
  const complaints = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

  return {
    complaints,
    lastDoc: snapshot.docs[snapshot.docs.length - 1]?.id,
    hasMore: snapshot.docs.length === limit,
  };
});

/**
 * Update complaint status (admin only)
 */
export const updateComplaintStatus = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  // Check admin role
  const userDoc = await db.collection('users').doc(context.auth.uid).get();
  if (userDoc.data()?.role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }

  const { complaintId, status, adminNotes } = data;

  await db.collection('complaints').doc(complaintId).update({
    status,
    adminNotes: adminNotes || '',
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedBy: context.auth.uid,
  });

  return { success: true };
});

/**
 * Get dashboard stats (admin only)
 */
export const getDashboardStats = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const userDoc = await db.collection('users').doc(context.auth.uid).get();
  if (userDoc.data()?.role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }

  const [totalComplaints, resolvedComplaints, usersSnapshot, recentComplaints] = await Promise.all([
    db.collection('complaints').count().get(),
    db.collection('complaints').where('status', '==', 'resolved').count().get(),
    db.collection('users').where('role', '==', 'citizen').count().get(),
    db.collection('complaints').orderBy('createdAt', 'desc').limit(10).get(),
  ]);

  return {
    totalComplaints: totalComplaints.data().count,
    resolvedComplaints: resolvedComplaints.data().count,
    totalUsers: usersSnapshot.data().count,
    resolutionRate: totalComplaints.data().count > 0
      ? (resolvedComplaints.data().count / totalComplaints.data().count * 100).toFixed(1)
      : 0,
    recentComplaints: recentComplaints.docs.map(doc => ({ id: doc.id, ...doc.data() })),
  };
});