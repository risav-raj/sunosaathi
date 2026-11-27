import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/logger.dart';

class ComplaintTrackingScreen extends ConsumerStatefulWidget {
  final String complaintId;

  const ComplaintTrackingScreen({super.key, required this.complaintId});

  @override
  ConsumerState<ComplaintTrackingScreen> createState() => _ComplaintTrackingScreenState();
}

class _ComplaintTrackingScreenState extends ConsumerState<ComplaintTrackingScreen> {
  Map<String, dynamic>? _complaint;
  bool _isLoading = true;
  String _currentLanguage = 'hi';

  @override
  void initState() {
    super.initState();
    _loadLanguage();
    _loadComplaint();
  }

  Future<void> _loadLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _currentLanguage = prefs.getString(AppConstants.keyPreferredLanguage) ?? 'hi';
    });
  }

  Future<void> _loadComplaint() async {
    setState(() => _isLoading = true);

    try {
      // Demo data
      final demoComplaints = {
        'SS-2026-0001': {
          'complaintId': 'SS-2026-0001',
          'categoryId': 'road_damage',
          'title': 'सड़क में बड़ा गड्ढा',
          'status': 'in_progress',
          'date': '25 Nov 2026',
          'updatedAt': '26 Nov 2026',
          'statusHistory': [
            {'status': 'submitted', 'date': '25 Nov 2026', 'time': '10:30 AM', 'remark': 'शिकायत दर्ज की गई', 'updatedBy': 'User'},
            {'status': 'under_review', 'date': '25 Nov 2026', 'time': '2:15 PM', 'remark': 'समीक्षा के लिए भेजा गया', 'updatedBy': 'System'},
            {'status': 'assigned', 'date': '26 Nov 2026', 'time': '9:00 AM', 'remark': 'सड़क विभाग को सौंपा गया', 'updatedBy': 'Admin'},
            {'status': 'in_progress', 'date': '26 Nov 2026', 'time': '11:30 AM', 'remark': 'कार्य शुरू हो गया है', 'updatedBy': 'Worker'},
          ],
        },
        'SS-2026-0002': {
          'complaintId': 'SS-2026-0002',
          'categoryId': 'streetlight',
          'title': 'स्ट्रीटलाइट नहीं जल रही',
          'status': 'resolved',
          'date': '20 Nov 2026',
          'updatedAt': '22 Nov 2026',
          'statusHistory': [
            {'status': 'submitted', 'date': '20 Nov 2026', 'time': '8:00 PM', 'remark': 'शिकायत दर्ज की गई', 'updatedBy': 'User'},
            {'status': 'under_review', 'date': '21 Nov 2026', 'time': '10:00 AM', 'remark': 'समीक्षा के लिए भेजा गया', 'updatedBy': 'System'},
            {'status': 'assigned', 'date': '21 Nov 2026', 'time': '2:00 PM', 'remark': 'बिजली विभाग को सौंपा गया', 'updatedBy': 'Admin'},
            {'status': 'in_progress', 'date': '22 Nov 2026', 'time': '10:00 AM', 'remark': 'बल्ब बदला जा रहा है', 'updatedBy': 'Worker'},
            {'status': 'resolved', 'date': '22 Nov 2026', 'time': '4:30 PM', 'remark': 'स्ट्रीटलाइट ठीक हो गई, चालू है', 'updatedBy': 'Worker'},
          ],
        },
      };

      await Future.delayed(const Duration(milliseconds: 300));

      if (mounted) {
        _complaint = demoComplaints[widget.complaintId] ?? demoComplaints['SS-2026-0001']!;
        setState(() => _isLoading = false);
      }
    } catch (e) {
      Logger.error('Failed to load complaint', e);
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(
        body: Container(
          decoration: const BoxDecoration(gradient: AppTheme.backgroundGradient),
          child: Center(child: CircularProgressIndicator(color: AppTheme.primaryOrange)),
        ),
      );
    }

    final complaint = _complaint!;
    final category = AppConstants.complaintCategories
        .firstWhere((c) => c.id == complaint['categoryId']);
    final currentStatus = AppConstants.complaintStatuses
        .firstWhere((s) => s.id == complaint['status']);

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.backgroundGradient),
        child: SafeArea(
          child: Column(
            children: [
              // Header
              Padding(
                padding: const EdgeInsets.all(20),
                child: Row(
                  children: [
                    IconButton(
                      onPressed: () => context.pop(),
                      icon: Icon(Icons.arrow_back_rounded, color: AppTheme.textPrimary, size: 24),
                    ),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'शिकायत ट्रैकिंग',
                            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: AppTheme.textPrimary,
                            ),
                          ),
                          Text(
                            complaint['complaintId'],
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: AppTheme.textSecondary,
                              fontFamily: 'monospace',
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      onPressed: () => context.push('/complaint-details/${widget.complaintId}'),
                      icon: Icon(Icons.info_rounded, color: AppTheme.primaryOrange),
                    ),
                  ],
                ),
              ).animate().fadeIn().slideY(begin: -0.2),

              // Progress Overview
              Container(
                margin: const EdgeInsets.symmetric(horizontal: 16),
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      currentStatus.color.withOpacity(0.15),
                      currentStatus.color.withOpacity(0.05),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: currentStatus.color.withOpacity(0.3)),
                ),
                child: Column(
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 56,
                          height: 56,
                          decoration: BoxDecoration(
                            color: currentStatus.color,
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            _getStatusIcon(currentStatus.id),
                            color: Colors.white,
                            size: 28,
                          ),
                        ),
                        const SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'वर्तमान स्थिति',
                                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                                  color: AppTheme.textSecondary,
                                ),
                              ),
                              Text(
                                currentStatus.getLocalizedName(_currentLanguage),
                                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                  fontWeight: FontWeight.w700,
                                  color: currentStatus.color,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),
                    Text(
                      _getStatusMessage(currentStatus.id, _currentLanguage),
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: AppTheme.textSecondary,
                        height: 1.5,
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ).animate().fadeIn(delay: 100.ms).slideY(begin: 0.2),

              const SizedBox(height: 24),

              // Status Timeline
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'प्रगति समयरेखा',
                        style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppTheme.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 16),
                      Expanded(
                        child: ListView.builder(
                          physics: const BouncingScrollPhysics(),
                          itemCount: (complaint['statusHistory'] as List).length,
                          itemBuilder: (context, index) {
                            final history = (complaint['statusHistory'] as List)[index];
                            final historyStatus = AppConstants.complaintStatuses
                                .firstWhere((s) => s.id == history['status']);
                            final isLast = index == (complaint['statusHistory'] as List).length - 1;
                            final isCurrent = history['status'] == complaint['status'];

                            return _TimelineItem(
                              status: historyStatus,
                              date: history['date'],
                              time: history['time'],
                              remark: history['remark'],
                              updatedBy: history['updatedBy'],
                              isLast: isLast,
                              isCurrent: isCurrent,
                              isCompleted: _isStatusCompleted(history['status'], complaint['status']),
                            ).animate().fadeIn(delay: (200 + index * 100).ms).slideX(begin: -0.2);
                          },
                        ),
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 16),

              // Demo Notice
              Container(
                margin: const EdgeInsets.symmetric(horizontal: 16),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppTheme.warningOrange.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppTheme.warningOrange.withOpacity(0.3)),
                ),
                child: Row(
                  children: [
                    Icon(Icons.info_rounded, color: AppTheme.warningOrange, size: 24),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'डेमो मोड: स्टेटस परिवर्तन सिम्युलेटेड हैं। वास्तविक सरकारी अपडेट नहीं।',
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: AppTheme.warningOrange,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                  ],
                ),
              ).animate().fadeIn(delay: 600.ms),

              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }

  bool _isStatusCompleted(String historyStatus, String currentStatus) {
    final statusOrder = ['submitted', 'under_review', 'assigned', 'in_progress', 'resolved', 'rejected'];
    final historyIndex = statusOrder.indexOf(historyStatus);
    final currentIndex = statusOrder.indexOf(currentStatus);
    return historyIndex <= currentIndex;
  }

  IconData _getStatusIcon(String statusId) {
    switch (statusId) {
      case 'submitted':
        return Icons.send_rounded;
      case 'under_review':
        return Icons.rate_review_rounded;
      case 'assigned':
        return Icons.assignment_ind_rounded;
      case 'in_progress':
        return Icons.engineering_rounded;
      case 'resolved':
        return Icons.check_circle_rounded;
      case 'rejected':
        return Icons.cancel_rounded;
      default:
        return Icons.help_rounded;
    }
  }

  String _getStatusMessage(String statusId, String languageCode) {
    final messages = {
      'submitted': {
        'hi': 'आपकी शिकायत दर्ज हो गई है। जल्द ही इसकी समीक्षा की जाएगी।',
        'en': 'Your complaint has been submitted. It will be reviewed soon.',
        'bho': 'रउर शिकायत दर्ज भइल। जल्द समीक्षा होई।',
        'mai': 'अपन शिकायत दर्ज भएल। जल्द समीक्षा होइत।',
      },
      'under_review': {
        'hi': 'शिकायत की समीक्षा चल रही है। कृपया प्रतीक्षा करें।',
        'en': 'Complaint is under review. Please wait.',
        'bho': 'शिकायत के समीक्षा चलत बा। कृपया प्रतीक्षा करीं।',
        'mai': 'शिकायत के समीक्षा चलैत अछि। कृपया प्रतीक्षा करैत।',
      },
      'assigned': {
        'hi': 'संबंधित विभाग को शिकायत सौंप दी गई है। जल्द कार्यवाई होगी।',
        'en': 'Complaint assigned to relevant department. Action will be taken soon.',
        'bho': 'संबंधित विभाग के शिकायत सौंप देल गइल। जल्द कार्रवाई होई।',
        'mai': 'संबंधित विभाग के शिकायत सौंप देइल गेल। जल्द कार्रवाई होइत।',
      },
      'in_progress': {
        'hi': 'समस्या के समाधान पर कार्य चल रहा है।',
        'en': 'Work is in progress to resolve the issue.',
        'bho': 'समस्या के समाधान पर काम चलत बा।',
        'mai': 'समस्या के समाधान पर काम चलैत अछि।',
      },
      'resolved': {
        'hi': 'शिकायत का समाधान हो गया है। धन्यवाद!',
        'en': 'Complaint has been resolved. Thank you!',
        'bho': 'शिकायत के समाधान भइल। धन्यवाद!',
        'mai': 'शिकायत के समाधान भएल। धन्यवाद!',
      },
      'rejected': {
        'hi': 'शिकायत अस्वीकृत कर दी गई। अधिक जानकारी के लिए संपर्क करें।',
        'en': 'Complaint was rejected. Contact for more information.',
        'bho': 'शिकायत अस्वीकृत भइल। जानकारी खातिर संपर्क करीं।',
        'mai': 'शिकायत अस्वीकृत भएल। जानकारी खातिर संपर्क करैत।',
      },
    };
    return messages[statusId]?[languageCode] ?? messages[statusId]?['hi'] ?? '';
  }
}

class _TimelineItem extends StatelessWidget {
  final ComplaintStatus status;
  final String date;
  final String time;
  final String remark;
  final String updatedBy;
  final bool isLast;
  final bool isCurrent;
  final bool isCompleted;

  const _TimelineItem({
    required this.status,
    required this.date,
    required this.time,
    required this.remark,
    required this.updatedBy,
    required this.isLast,
    required this.isCurrent,
    required this.isCompleted,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Timeline
        Column(
          children: [
            Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color: isCompleted ? status.color : AppTheme.dividerColor,
                shape: BoxShape.circle,
                border: isCurrent
                    ? Border.all(color: status.color, width: 4)
                    : isCompleted
                        ? Border.all(color: status.color, width: 2)
                        : null,
              ),
              child: isCompleted
                  ? Icon(Icons.check_rounded, color: isCurrent ? Colors.white : status.color, size: 16)
                  : null,
            ),
            if (!isLast)
              Expanded(
                child: Container(
                  width: 2,
                  color: AppTheme.dividerColor,
                  margin: const EdgeInsets.only(top: 4, bottom: 4),
                ),
              ),
          ],
        ),
        const SizedBox(width: 16),

        // Content
        Expanded(
          child: Padding(
            padding: const EdgeInsets.only(bottom: 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: isCompleted
                            ? status.color.withOpacity(0.15)
                            : AppTheme.dividerColor.withOpacity(0.3),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        status.getLocalizedName('hi'),
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: isCompleted ? status.color : AppTheme.textHint,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    if (isCurrent) ...[
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppTheme.primaryOrange,
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          'वर्तमान',
                          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: Colors.white,
                            fontWeight: FontWeight.w600,
                            fontSize: 10,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  remark,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: isCurrent ? AppTheme.textPrimary : AppTheme.textSecondary,
                    fontWeight: isCurrent ? FontWeight.w600 : FontWeight.w400,
                  ),
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    Text(
                      '$date, $time',
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: AppTheme.textHint,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Text(
                      'द्वारा: $updatedBy',
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: AppTheme.textHint,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}