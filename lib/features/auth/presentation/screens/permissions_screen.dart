import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/services/initialization_service.dart';
import '../../../../core/utils/logger.dart';

class PermissionsScreen extends ConsumerStatefulWidget {
  const PermissionsScreen({super.key});

  @override
  ConsumerState<PermissionsScreen> createState() => _PermissionsScreenState();
}

class _PermissionsScreenState extends ConsumerState<PermissionsScreen> {
  final List<PermissionItem> _permissions = [
    PermissionItem(
      permission: Permission.microphone,
      title: 'माइक्रोफोन',
      titleEn: 'Microphone',
      description: 'आवाज़ से शिकायत दर्ज करने के लिए',
      descriptionEn: 'To record voice complaints',
      icon: Icons.mic_rounded,
      color: AppTheme.primaryOrange,
      isRequired: true,
    ),
    PermissionItem(
      permission: Permission.location,
      title: 'स्थान',
      titleEn: 'Location',
      description: 'शिकायत की जगह अपने आप पता लगाने के लिए',
      descriptionEn: 'To auto-detect complaint location',
      icon: Icons.location_on_rounded,
      color: AppTheme.infoBlue,
      isRequired: false,
    ),
    PermissionItem(
      permission: Permission.camera,
      title: 'कैमरा',
      titleEn: 'Camera',
      description: 'समस्या की फोटो खींचने के लिए',
      descriptionEn: 'To capture problem photos',
      icon: Icons.camera_alt_rounded,
      color: AppTheme.successGreen,
      isRequired: false,
    ),
    PermissionItem(
      permission: Permission.notification,
      title: 'सूचनाएं',
      titleEn: 'Notifications',
      description: 'शिकायत स्टेटस अपडेट पाने के लिए',
      descriptionEn: 'To get complaint status updates',
      icon: Icons.notifications_rounded,
      color: AppTheme.warningOrange,
      isRequired: false,
    ),
    PermissionItem(
      permission: Permission.photos,
      title: 'गैलरी',
      titleEn: 'Photo Gallery',
      description: 'फोटो चुनने के लिए',
      descriptionEn: 'To select photos from gallery',
      icon: Icons.photo_library_rounded,
      color: AppTheme.primaryOrangeLight,
      isRequired: false,
    ),
  ];

  Map<Permission, PermissionStatus> _permissionStatuses = {};
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _checkPermissions();
  }

  Future<void> _checkPermissions() async {
    final statuses = <Permission, PermissionStatus>{};
    for (final item in _permissions) {
      statuses[item.permission] = await item.permission.status;
    }
    if (mounted) {
      setState(() => _permissionStatuses = statuses);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: AppTheme.backgroundGradient,
        ),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Back button
                IconButton(
                  onPressed: () => context.go('/language-selection'),
                  icon: Icon(Icons.arrow_back_rounded, color: AppTheme.textPrimary, size: 28),
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(),
                ).animate().fadeIn().slideX(begin: -0.2),

                const SizedBox(height: 8),

                // Header
                Text(
                  'अनुमतियां दें',
                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: AppTheme.textPrimary,
                  ),
                ).animate().fadeIn(delay: 100.ms).slideY(begin: 0.2),

                const SizedBox(height: 4),

                Text(
                  'Suno Saathi को ठीक से काम करने के लिए\nइन अनुमतियों की जरूरत है',
                  style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                    color: AppTheme.textSecondary,
                  ),
                ).animate().fadeIn(delay: 150.ms).slideY(begin: 0.2),

                const SizedBox(height: 32),

                // Permission List
                Expanded(
                  child: ListView.separated(
                    itemCount: _permissions.length,
                    separatorBuilder: (context, index) => const SizedBox(height: 12),
                    itemBuilder: (context, index) {
                      final item = _permissions[index];
                      final status = _permissionStatuses[item.permission] ?? PermissionStatus.denied;
                      final isGranted = status.isGranted;
                      return _PermissionCard(
                        item: item,
                        isGranted: isGranted,
                        status: status,
                        onRequest: () => _requestPermission(item),
                        onOpenSettings: () => _openSettings(item),
                      ).animate().fadeIn(delay: (200 + index * 80).ms).slideX(begin: 0.2);
                    },
                  ),
                ),

                const SizedBox(height: 24),

                // Continue Button
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: _isLoading ? null : _continue,
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 18),
                    ),
                    child: _isLoading
                        ? SizedBox(
                            height: 24,
                            width: 24,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.5,
                              valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                            ),
                          )
                        : Text(
                            'जारी रखें',
                            style: Theme.of(context).textTheme.labelLarge?.copyWith(
                              color: Colors.white,
                              fontSize: 16,
                            ),
                          ),
                  ),
                ).animate().fadeIn(delay: 500.ms).slideY(begin: 0.2),

                const SizedBox(height: 16),

                // Note
                Text(
                  'माइक्रोफोन जरूरी है, बाकी वैकल्पिक हैं। बाद में सेटिंग्स से बदल सकते हैं।',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppTheme.textHint,
                  ),
                  textAlign: TextAlign.center,
                ).animate().fadeIn(delay: 600.ms),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _requestPermission(PermissionItem item) async {
    try {
      final status = await item.permission.request();
      setState(() {
        _permissionStatuses[item.permission] = status;
      });

      // Save permission status
      final prefs = await SharedPreferences.getInstance();
      switch (item.permission) {
        case Permission.microphone:
          await prefs.setBool(AppConstants.keyMicrophonePermissionGranted, status.isGranted);
          break;
        case Permission.location:
          await prefs.setBool(AppConstants.keyLocationPermissionGranted, status.isGranted);
          break;
        case Permission.notification:
          await prefs.setBool(AppConstants.keyNotificationsEnabled, status.isGranted);
          break;
      }

      Logger.info('Permission ${item.permission}: $status');
    } catch (e) {
      Logger.error('Permission request failed', e);
    }
  }

  Future<void> _openSettings(PermissionItem item) async {
    await openAppSettings();
  }

  Future<void> _continue() async {
    setState(() => _isLoading = true);

    // Check if microphone permission is granted (required)
    final micStatus = _permissionStatuses[Permission.microphone] ?? PermissionStatus.denied;
    if (!micStatus.isGranted) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('माइक्रोफोन की अनुमति आवश्यक है। कृपया अनुमति दें।'),
            backgroundColor: AppTheme.errorRed,
          ),
        );
      }
      setState(() => _isLoading = false);
      return;
    }

    try {
      await InitializationService.setOnboardingComplete(true);
      if (mounted) {
        context.go('/home');
      }
    } catch (e) {
      Logger.error('Failed to complete onboarding', e);
      if (mounted) {
        context.go('/home'); // Still navigate to home
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }
}

class PermissionItem {
  final Permission permission;
  final String title;
  final String titleEn;
  final String description;
  final String descriptionEn;
  final IconData icon;
  final Color color;
  final bool isRequired;

  const PermissionItem({
    required this.permission,
    required this.title,
    required this.titleEn,
    required this.description,
    required this.descriptionEn,
    required this.icon,
    required this.color,
    required this.isRequired,
  });
}

class _PermissionCard extends StatelessWidget {
  final PermissionItem item;
  final bool isGranted;
  final PermissionStatus status;
  final VoidCallback onRequest;
  final VoidCallback onOpenSettings;

  const _PermissionCard({
    required this.item,
    required this.isGranted,
    required this.status,
    required this.onRequest,
    required this.onOpenSettings,
  });

  @override
  Widget build(BuildContext context) {
    final isPermanentlyDenied = status.isPermanentlyDenied;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.surfaceWhite,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isGranted ? item.color.withOpacity(0.5) : AppTheme.dividerColor,
          width: isGranted ? 2 : 1.5,
        ),
        boxShadow: AppTheme.cardShadow,
      ),
      child: Row(
        children: [
          // Icon Container
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  item.color.withOpacity(isGranted ? 0.2 : 0.1),
                  item.color.withOpacity(isGranted ? 0.1 : 0.05),
                ],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Center(
              child: Icon(
                item.icon,
                size: 28,
                color: isGranted ? item.color : AppTheme.textSecondary,
              ),
            ),
          ),

          const SizedBox(width: 16),

          // Permission Info
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      item.title,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: AppTheme.textPrimary,
                      ),
                    ),
                    if (item.isRequired) ...[
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppTheme.errorRed.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          'आवश्यक',
                          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: AppTheme.errorRed,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  item.titleEn,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppTheme.textHint,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  item.description,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppTheme.textSecondary,
                  ),
                ),
              ],
            ),
          ),

          // Status / Action
          Column(
            children: [
              if (isGranted)
                Container(
                  width: 28,
                  height: 28,
                  decoration: BoxDecoration(
                    color: item.color,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(Icons.check_rounded, color: Colors.white, size: 18),
                )
              else if (isPermanentlyDenied)
                TextButton.icon(
                  onPressed: onOpenSettings,
                  icon: Icon(Icons.settings_rounded, size: 16, color: item.color),
                  label: Text(
                    'सेटिंग्स',
                    style: TextStyle(color: item.color, fontWeight: FontWeight.w600),
                  ),
                  style: TextButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  ),
                )
              else
                ElevatedButton(
                  onPressed: onRequest,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: item.color,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
                    minimumSize: Size.zero,
                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  child: Text(
                    'अनुमति दें',
                    style: Theme.of(context).textTheme.labelMedium?.copyWith(
                      color: Colors.white,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}