import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter_tts/flutter_tts.dart';

import '../constants/app_constants.dart';
import '../utils/logger.dart';

class InitializationService {
  static Future<void> initialize() async {
    try {
      Logger.info('Starting app initialization...');

      // Initialize SharedPreferences
      await _initSharedPreferences();

      // Initialize TTS
      await _initTTS();

      // Request permissions
      await _requestPermissions();

      // Initialize Firebase Messaging
      await _initFirebaseMessaging();

      // Initialize Crashlytics
      await _initCrashlytics();

      // Check connectivity
      await _checkConnectivity();

      // Load user preferences
      await _loadUserPreferences();

      Logger.info('App initialization completed successfully');
    } catch (e, stackTrace) {
      Logger.error('Initialization failed', e, stackTrace);
      rethrow;
    }
  }

  static Future<void> _initSharedPreferences() async {
    // SharedPreferences is initialized automatically when first accessed
    Logger.debug('SharedPreferences ready');
  }

  static Future<void> _initTTS() async {
    try {
      final flutterTts = FlutterTts();
      await flutterTts.setLanguage('hi-IN');
      await flutterTts.setSpeechRate(0.5);
      await flutterTts.setVolume(1.0);
      await flutterTts.setPitch(1.0);
      Logger.debug('TTS initialized');
    } catch (e) {
      Logger.warning('TTS initialization failed: $e');
    }
  }

  static Future<void> _requestPermissions() async {
    // Request microphone permission
    try {
      final micStatus = await Permission.microphone.request();
      Logger.info('Microphone permission: $micStatus');
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(AppConstants.keyMicrophonePermissionGranted, micStatus.isGranted);
    } catch (e) {
      Logger.warning('Microphone permission request failed: $e');
    }

    // Request location permission
    try {
      final locStatus = await Permission.location.request();
      Logger.info('Location permission: $locStatus');
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(AppConstants.keyLocationPermissionGranted, locStatus.isGranted);
    } catch (e) {
      Logger.warning('Location permission request failed: $e');
    }

    // Request notification permission
    try {
      final notifStatus = await Permission.notification.request();
      Logger.info('Notification permission: $notifStatus');
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(AppConstants.keyNotificationsEnabled, notifStatus.isGranted);
    } catch (e) {
      Logger.warning('Notification permission request failed: $e');
    }
  }

  static Future<void> _initFirebaseMessaging() async {
    try {
      final messaging = FirebaseMessaging.instance;

      // Request permission for notifications
      final settings = await messaging.requestPermission(
        alert: true,
        badge: true,
        sound: true,
      );
      Logger.info('Firebase Messaging permission: ${settings.authorizationStatus}');

      // Get FCM token
      final token = await messaging.getToken();
      Logger.debug('FCM Token: $token');

      // Handle foreground messages
      FirebaseMessaging.onMessage.listen((RemoteMessage message) {
        Logger.info('Foreground message: ${message.notification?.title}');
      });

      // Handle background messages
      FirebaseMessaging.onMessageOpenedApp.listen((RemoteMessage message) {
        Logger.info('Background message opened: ${message.notification?.title}');
      });
    } catch (e) {
      Logger.warning('Firebase Messaging initialization failed: $e');
    }
  }

  static Future<void> _initCrashlytics() async {
    try {
      await FirebaseCrashlytics.instance.setCrashlyticsCollectionEnabled(true);
      FlutterError.onError = (errorDetails) {
        FirebaseCrashlytics.instance.recordFlutterFatalError(errorDetails);
      };
      Logger.debug('Crashlytics initialized');
    } catch (e) {
      Logger.warning('Crashlytics initialization failed: $e');
    }
  }

  static Future<void> _checkConnectivity() async {
    try {
      final connectivity = Connectivity();
      final result = await connectivity.checkConnectivity();
      Logger.info('Connectivity: $result');
    } catch (e) {
      Logger.warning('Connectivity check failed: $e');
    }
  }

  static Future<void> _loadUserPreferences() async {
    try {
      final prefs = await SharedPreferences.getInstance();

      // Check if onboarding is complete
      final onboardingComplete = prefs.getBool(AppConstants.keyOnboardingComplete) ?? false;
      Logger.info('Onboarding complete: $onboardingComplete');

      // Load preferred language
      final language = prefs.getString(AppConstants.keyPreferredLanguage) ?? 'hi';
      Logger.info('Preferred language: $language');

      // Load demo mode setting
      final demoMode = prefs.getBool(AppConstants.keyDemoMode) ?? true;
      Logger.info('Demo mode: $demoMode');

      // Load voice enabled setting
      final voiceEnabled = prefs.getBool(AppConstants.keyVoiceEnabled) ?? true;
      Logger.info('Voice enabled: $voiceEnabled');
    } catch (e) {
      Logger.warning('Failed to load user preferences: $e');
    }
  }

  static Future<void> setOnboardingComplete(bool complete) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(AppConstants.keyOnboardingComplete, complete);
  }

  static Future<void> setPreferredLanguage(String languageCode) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(AppConstants.keyPreferredLanguage, languageCode);
  }

  static Future<void> setDemoMode(bool enabled) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(AppConstants.keyDemoMode, enabled);
  }

  static Future<void> setVoiceEnabled(bool enabled) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(AppConstants.keyVoiceEnabled, enabled);
  }

  static Future<void> saveUserData({
    required String userId,
    required String name,
    required String phone,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(AppConstants.keyUserId, userId);
    await prefs.setString(AppConstants.keyUserName, name);
    await prefs.setString(AppConstants.keyUserPhone, phone);
  }

  static Future<Map<String, String?>> getUserData() async {
    final prefs = await SharedPreferences.getInstance();
    return {
      'userId': prefs.getString(AppConstants.keyUserId),
      'name': prefs.getString(AppConstants.keyUserName),
      'phone': prefs.getString(AppConstants.keyUserPhone),
    };
  }

  static Future<void> clearUserData() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(AppConstants.keyUserId);
    await prefs.remove(AppConstants.keyUserName);
    await prefs.remove(AppConstants.keyUserPhone);
  }
}