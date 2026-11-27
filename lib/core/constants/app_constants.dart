import 'package:flutter/material.dart';

class AppConstants {
  // App Info
  static const String appName = 'Suno Saathi';
  static const String appTagline = 'Aap Boliye, Suno Saathi Sunega';
  static const String appVersion = '1.0.0';
  static const String packageName = 'com.sunosaathi.app';

  // Supported Languages
  static const List<Locale> supportedLocales = [
    Locale('hi', 'IN'), // Hindi
    Locale('en', 'IN'), // English
    Locale('bho', 'IN'), // Bhojpuri
    Locale('mai', 'IN'), // Maithili
    Locale('hi', 'IN'), // Hinglish (using hi locale with custom handling)
  ];

  static const Locale defaultLocale = Locale('hi', 'IN');

  // Language Codes
  static const String langHindi = 'hi';
  static const String langEnglish = 'en';
  static const String langBhojpuri = 'bho';
  static const String langMaithili = 'mai';
  static const String langHinglish = 'hinglish';

  // Language Display Names
  static const Map<String, String> languageNames = {
    'hi': 'हिंदी',
    'en': 'English',
    'bho': 'भोजपुरी',
    'mai': 'मैथिली',
    'hinglish': 'Hinglish',
  };

  // Language Native Names
  static const Map<String, String> languageNativeNames = {
    'hi': 'हिंदी',
    'en': 'English',
    'bho': 'भोजपुरी',
    'mai': 'मैथिली',
    'hinglish': 'हिंग्लिश',
  };

  // Complaint Categories
  static const List<ComplaintCategory> complaintCategories = [
    ComplaintCategory(
      id: 'road_damage',
      name: 'Road Damage',
      nameHi: 'सड़क की समस्या',
      nameBho: 'सड़क के समस्या',
      nameMai: 'सड़क के समस्या',
      icon: 'road_damage',
      color: Color(0xFFFF6B35),
      description: 'Potholes, broken roads, damaged footpaths',
      descriptionHi: 'गड्ढे, टूटी सड़कें, टूटे फुटपाथ',
      keywords: [
        'sadak', 'road', 'gaddha', 'pothole', 'broken', 'tuti', 'footpath',
        'सड़क', 'गड्ढा', 'टूटी', 'फुटपाथ', 'रास्ता'
      ],
    ),
    ComplaintCategory(
      id: 'streetlight',
      name: 'Streetlight',
      nameHi: 'स्ट्रीटलाइट',
      nameBho: 'स्ट्रीटलाइट',
      nameMai: 'स्ट्रीटलाइट',
      icon: 'streetlight',
      color: Color(0xFFFFC107),
      description: 'Broken streetlights, lights not working',
      descriptionHi: 'टूटी स्ट्रीटलाइट, लाइट नहीं जल रही',
      keywords: [
        'streetlight', 'light', 'bulb', 'lamp', 'pole', 'andhera', 'bijli',
        'स्ट्रीटलाइट', 'लाइट', 'बल्ब', 'खंभा', 'अंधेरा', 'बिजली'
      ],
    ),
    ComplaintCategory(
      id: 'water_supply',
      name: 'Water Supply',
      nameHi: 'पानी की समस्या',
      nameBho: 'पानी के समस्या',
      nameMai: 'पानी के समस्या',
      icon: 'water_supply',
      color: Color(0xFF2196F3),
      description: 'Water leakage, dirty water, supply interruption',
      descriptionHi: 'पानी का रिसाव, गंदा पानी, पानी नहीं आ रहा',
      keywords: [
        'water', 'pani', 'leak', 'leakage', 'dirty', 'ganda', 'supply', 'tap',
        'पानी', 'लीक', 'गंदा', 'नल', 'आपूर्ति', 'रिसाव'
      ],
    ),
    ComplaintCategory(
      id: 'garbage',
      name: 'Garbage Collection',
      nameHi: 'कचरा संग्रह',
      nameBho: 'कचरा संग्रह',
      nameMai: 'कचरा संग्रह',
      icon: 'garbage',
      color: Color(0xFF4CAF50),
      description: 'Overflowing bins, uncollected garbage',
      descriptionHi: 'भरे कचरा डिब्बे, कचरा नहीं उठा',
      keywords: [
        'garbage', 'kachra', 'dustbin', 'bin', 'trash', 'waste', 'clean',
        'कचरा', 'डिब्बा', 'गंदगी', 'सफाई', 'कूड़ा'
      ],
    ),
  ];

  // Complaint Statuses
  static const List<ComplaintStatus> complaintStatuses = [
    ComplaintStatus(
      id: 'submitted',
      name: 'Submitted',
      nameHi: 'जमा किया गया',
      color: Color(0xFF2196F3),
      order: 1,
    ),
    ComplaintStatus(
      id: 'under_review',
      name: 'Under Review',
      nameHi: 'समीक्षा में',
      color: Color(0xFFFF9800),
      order: 2,
    ),
    ComplaintStatus(
      id: 'assigned',
      name: 'Assigned',
      nameHi: 'नियुक्त किया गया',
      color: Color(0xFF9C27B0),
      order: 3,
    ),
    ComplaintStatus(
      id: 'in_progress',
      name: 'In Progress',
      nameHi: 'कार्य प्रगति पर है',
      color: Color(0xFF3F51B5),
      order: 4,
    ),
    ComplaintStatus(
      id: 'resolved',
      name: 'Resolved',
      nameHi: 'हल हो गया',
      color: Color(0xFF4CAF50),
      order: 5,
    ),
    ComplaintStatus(
      id: 'rejected',
      name: 'Rejected',
      nameHi: 'अस्वीकृत',
      color: Color(0xFFF44336),
      order: 6,
    ),
  ];

  // Demo Mode
  static const bool isDemoMode = true;
  static const String demoPrefix = 'DEMO-';
  static const int demoComplaintStartNumber = 1000;

  // Animation Durations
  static const Duration shortAnimation = Duration(milliseconds: 200);
  static const Duration mediumAnimation = Duration(milliseconds: 400);
  static const Duration longAnimation = Duration(milliseconds: 600);

  // Voice Settings
  static const Duration voiceTimeout = Duration(seconds: 30);
  static const Duration voiceSilenceTimeout = Duration(seconds: 5);
  static const int voiceSampleRate = 16000;

  // Storage Keys
  static const String keyPreferredLanguage = 'preferred_language';
  static const String keyUserId = 'user_id';
  static const String keyUserName = 'user_name';
  static const String keyUserPhone = 'user_phone';
  static const String keyOnboardingComplete = 'onboarding_complete';
  static const String keyDemoMode = 'demo_mode';
  static const String keyVoiceEnabled = 'voice_enabled';
  static const String keyNotificationsEnabled = 'notifications_enabled';
  static const String keyLocationPermissionGranted = 'location_permission_granted';
  static const String keyMicrophonePermissionGranted = 'microphone_permission_granted';
  static const String keyCameraPermissionGranted = 'camera_permission_granted';
  static const String keyLastComplaintId = 'last_complaint_id';
  static const String keyPendingComplaints = 'pending_complaints';

  // Firestore Collections
  static const String collectionUsers = 'users';
  static const String collectionComplaints = 'complaints';
  static const String collectionComplaintHistory = 'complaint_history';
  static const String collectionConversationSessions = 'conversation_sessions';
  static const String collectionAdmins = 'admins';

  // Error Messages
  static const String errorNetwork = 'इंटरनेट कनेक्शन नहीं है। कृपया जांचें और पुनः प्रयास करें।';
  static const String errorMicrophonePermission = 'माइक्रोफोन की अनुमति आवश्यक है। कृपया सेटिंग्स में अनुमति दें।';
  static const String errorLocationPermission = 'स्थान की अनुमति आवश्यक है। कृपया सेटिंग्स में अनुमति दें।';
  static const String errorCameraPermission = 'कैमरे की अनुमति आवश्यक है। कृपया सेटिंग्स में अनुमति दें।';
  static const String errorSpeechRecognition = 'आवाज पहचान में समस्या आई। कृपया पुनः प्रयास करें।';
  static const String errorFirebase = 'सर्वर से कनेक्ट करने में समस्या। कृपया पुनः प्रयास करें।';
  static const String errorUnknown = 'कुछ गलत हो गया। कृपया पुनः प्रयास करें।';

  // Success Messages
  static const String successComplaintSubmitted = 'आपकी शिकायत सफलतापूर्वक दर्ज हो गई है।';
  static const String successProfileUpdated = 'प्रोफाइल अपडेट हो गया।';
  static const String successLanguageChanged = 'भाषा बदल दी गई।';

  // Regex Patterns
  static final RegExp phoneRegex = RegExp(r'^[6-9]\d{9}$');
  static final RegExp emailRegex = RegExp(r'^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$');
  static final RegExp hindiRegex = RegExp(r'[ऀ-ॿ]');
  static final RegExp englishRegex = RegExp(r'[a-zA-Z]');
}

class ComplaintCategory {
  final String id;
  final String name;
  final String nameHi;
  final String nameBho;
  final String nameMai;
  final String icon;
  final Color color;
  final String description;
  final String descriptionHi;
  final List<String> keywords;

  const ComplaintCategory({
    required this.id,
    required this.name,
    required this.nameHi,
    required this.nameBho,
    required this.nameMai,
    required this.icon,
    required this.color,
    required this.description,
    required this.descriptionHi,
    required this.keywords,
  });

  String getLocalizedName(String languageCode) {
    switch (languageCode) {
      case 'hi':
        return nameHi;
      case 'bho':
        return nameBho;
      case 'mai':
        return nameMai;
      default:
        return name;
    }
  }

  String getLocalizedDescription(String languageCode) {
    switch (languageCode) {
      case 'hi':
      case 'bho':
      case 'mai':
        return descriptionHi;
      default:
        return description;
    }
  }
}

class ComplaintStatus {
  final String id;
  final String name;
  final String nameHi;
  final Color color;
  final int order;

  const ComplaintStatus({
    required this.id,
    required this.name,
    required this.nameHi,
    required this.color,
    required this.order,
  });

  String getLocalizedName(String languageCode) {
    switch (languageCode) {
      case 'hi':
      case 'bho':
      case 'mai':
        return nameHi;
      default:
        return name;
    }
  }
}