import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:geolocator/geolocator.dart';
import 'package:geocoding/geocoding.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/services/initialization_service.dart';
import '../../../../core/utils/logger.dart';
import 'photo_evidence_screen.dart';

class LocationConfirmationScreen extends ConsumerStatefulWidget {
  final String categoryId;

  const LocationConfirmationScreen({super.key, required this.categoryId});

  @override
  ConsumerState<LocationConfirmationScreen> createState() => _LocationConfirmationScreenState();
}

class _LocationConfirmationScreenState extends ConsumerState<LocationConfirmationScreen> {
  String _locationName = '';
  double? _latitude;
  double? _longitude;
  bool _isGettingLocation = false;
  bool _locationPermissionGranted = false;
  String _currentLanguage = 'hi';

  final TextEditingController _locationController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _loadLanguage();
    _checkLocationPermission();
    _getCurrentLocation();
  }

  Future<void> _loadLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _currentLanguage = prefs.getString(AppConstants.keyPreferredLanguage) ?? 'hi';
    });
  }

  Future<void> _checkLocationPermission() async {
    final status = await Permission.location.status;
    setState(() {
      _locationPermissionGranted = status.isGranted;
    });
  }

  Future<void> _getCurrentLocation() async {
    if (!_locationPermissionGranted) return;

    setState(() => _isGettingLocation = true);

    try {
      final position = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
      );

      _latitude = position.latitude;
      _longitude = position.longitude;

      // Reverse geocode
      final placemarks = await placemarkFromCoordinates(
        position.latitude,
        position.longitude,
      );

      if (placemarks.isNotEmpty) {
        final place = placemarks.first;
        _locationName = [
          place.subLocality,
          place.locality,
          place.subAdministrativeArea,
          place.administrativeArea,
        ].where((e) => e != null && e!.isNotEmpty).join(', ');

        _locationController.text = _locationName;
      }

      setState(() {});
    } catch (e) {
      Logger.error('Failed to get location', e);
    } finally {
      if (mounted) setState(() => _isGettingLocation = false);
    }
  }

  @override
  void dispose() {
    _locationController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final category = AppConstants.complaintCategories
        .firstWhere((c) => c.id == widget.categoryId);

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: AppTheme.backgroundGradient,
        ),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Header
                Row(
                  children: [
                    IconButton(
                      onPressed: () => context.pop(),
                      icon: Icon(Icons.arrow_back_rounded, color: AppTheme.textPrimary, size: 24),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'स्थान की पुष्टि करें',
                            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: AppTheme.textPrimary,
                            ),
                          ),
                          Text(
                            'Confirm Location',
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: AppTheme.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ).animate().fadeIn().slideY(begin: -0.2),

                const SizedBox(height: 8),

                // Progress
                _ProgressIndicator(currentStep: 1).animate().fadeIn(delay: 100.ms),

                const SizedBox(height: 24),

                // Category Info
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        category.color.withOpacity(0.15),
                        category.color.withOpacity(0.05),
                      ],
                    ),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: category.color.withOpacity(0.3)),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [category.color.withOpacity(0.3), category.color.withOpacity(0.1)],
                          ),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Icon(
                          _getCategoryIcon(widget.categoryId),
                          color: category.color,
                          size: 24,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              category.getLocalizedName(_currentLanguage),
                              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                fontWeight: FontWeight.w700,
                                color: AppTheme.textPrimary,
                              ),
                            ),
                            Text(
                              category.getLocalizedDescription(_currentLanguage),
                              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                color: AppTheme.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ).animate().fadeIn(delay: 200.ms).slideY(begin: 0.2),

                const SizedBox(height: 24),

                // Location Input
                Text(
                  'आपका स्थान',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                    color: AppTheme.textPrimary,
                  ),
                ).animate().fadeIn(delay: 300.ms).slideX(begin: -0.2),

                const SizedBox(height: 12),

                // Current Location Card
                if (_latitude != null && _longitude != null)
                  Container(
                    padding: const EdgeInsets.all(16),
                    margin: const EdgeInsets.only(bottom: 16),
                    decoration: BoxDecoration(
                      color: AppTheme.surfaceWhite,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppTheme.successGreen.withOpacity(0.5), width: 1.5),
                      boxShadow: AppTheme.cardShadow,
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: [AppTheme.successGreen.withOpacity(0.2), AppTheme.successGreen.withOpacity(0.1)],
                            ),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Icon(Icons.my_location_rounded, color: AppTheme.successGreen, size: 24),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'वर्तमान स्थान',
                                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                                  color: AppTheme.successGreen,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                _locationName,
                                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                  color: AppTheme.textPrimary,
                                ),
                              ),
                            ],
                          ),
                        ),
                        TextButton.icon(
                          onPressed: _getCurrentLocation,
                          icon: _isGettingLocation
                              ? SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                              : Icon(Icons.refresh_rounded, size: 18),
                          label: Text('अपडेट करें'),
                          style: TextButton.styleFrom(
                            foregroundColor: AppTheme.primaryOrange,
                          ),
                        ),
                      ],
                    ),
                  ).animate().fadeIn(delay: 400.ms).slideY(begin: 0.2),

                // Manual Location Input
                TextField(
                  controller: _locationController,
                  decoration: InputDecoration(
                    hintText: 'गाँव, मोहल्ला या एरिया का नाम लिखें',
                    prefixIcon: Icon(Icons.location_on_rounded, color: AppTheme.textHint),
                    suffixIcon: _locationController.text.isNotEmpty
                        ? IconButton(
                            icon: Icon(Icons.clear_rounded, color: AppTheme.textHint),
                            onPressed: () => _locationController.clear(),
                          )
                        : null,
                  ),
                  onChanged: (value) {
                    setState(() => _locationName = value);
                  },
                ).animate().fadeIn(delay: 500.ms).slideX(begin: 0.2),

                const SizedBox(height: 16),

                // GPS Permission Notice
                if (!_locationPermissionGranted)
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppTheme.warningOrange.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppTheme.warningOrange.withOpacity(0.3)),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.location_off_rounded, color: AppTheme.warningOrange, size: 24),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'स्थान की अनुमति नहीं है',
                                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                                  color: AppTheme.warningOrange,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              Text(
                                'आप मैन्युअली स्थान लिख सकते हैं या सेटिंग्स से अनुमति दें।',
                                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                  color: AppTheme.textSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                        TextButton(
                          onPressed: () => openAppSettings(),
                          child: Text('सेटिंग्स खोलें'),
                        ),
                      ],
                    ),
                  ).animate().fadeIn(delay: 600.ms).slideY(begin: 0.2),

                const Spacer(),

                // Continue Button
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: _locationName.trim().isNotEmpty ? _continue : null,
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 18),
                    ),
                    child: Text(
                      'आगे बढ़ें',
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        color: Colors.white,
                        fontSize: 16,
                      ),
                    ),
                  ),
                ).animate().fadeIn(delay: 700.ms).slideY(begin: 0.2),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _continue() {
    context.push('/photo-evidence', extra: {
      'categoryId': widget.categoryId,
      'locationName': _locationName,
      'latitude': _latitude,
      'longitude': _longitude,
    });
  }

  IconData _getCategoryIcon(String categoryId) {
    switch (categoryId) {
      case 'road_damage':
        return Icons.directions_rounded;
      case 'streetlight':
        return Icons.lightbulb_rounded;
      case 'water_supply':
        return Icons.water_drop_rounded;
      case 'garbage':
        return Icons.delete_rounded;
      default:
        return Icons.report_rounded;
    }
  }
}

class _ProgressIndicator extends StatelessWidget {
  final int currentStep;

  const _ProgressIndicator({required this.currentStep});

  @override
  Widget build(BuildContext context) {
    final steps = [
      {'label': 'समस्या', 'labelEn': 'Problem'},
      {'label': 'स्थान', 'labelEn': 'Location'},
      {'label': 'विवरण', 'labelEn': 'Details'},
      {'label': 'फोटो', 'labelEn': 'Photo'},
      {'label': 'समीक्षा', 'labelEn': 'Review'},
    ];

    return Row(
      children: steps.asMap().entries.map((entry) {
        final index = entry.key;
        final step = entry.value;
        final isActive = index <= currentStep;
        final isCurrent = index == currentStep;

        return Expanded(
          child: Row(
            children: [
              Expanded(
                child: Column(
                  children: [
                    Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: isActive ? AppTheme.primaryOrange : AppTheme.dividerColor,
                        shape: BoxShape.circle,
                      ),
                      child: Center(
                        child: isActive
                            ? Icon(Icons.check_rounded, color: Colors.white, size: 16)
                            : Text(
                                '${index + 1}',
                                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                                  color: AppTheme.textHint,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      step['label']!,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: isActive ? AppTheme.primaryOrange : AppTheme.textHint,
                        fontWeight: isActive ? FontWeight.w600 : FontWeight.w400,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    Text(
                      step['labelEn']!,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: isActive ? AppTheme.primaryOrange.withOpacity(0.7) : AppTheme.textHint,
                        fontSize: 9,
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
              if (index < steps.length - 1)
                Expanded(
                  child: Container(
                    height: 3,
                    margin: const EdgeInsets.only(bottom: 36),
                    decoration: BoxDecoration(
                      color: index < currentStep ? AppTheme.primaryOrange : AppTheme.dividerColor,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
            ],
          ),
        );
      }).toList(),
    );
  }
}