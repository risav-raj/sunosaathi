import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_tts/flutter_tts.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/logger.dart';
import 'submission_confirmation_screen.dart';

class ComplaintReviewScreen extends ConsumerStatefulWidget {
  final String categoryId;
  final String locationName;
  final double? latitude;
  final double? longitude;
  final File? imageFile;
  final String? description;

  const ComplaintReviewScreen({
    super.key,
    required this.categoryId,
    required this.locationName,
    this.latitude,
    this.longitude,
    this.imageFile,
    this.description,
  });

  @override
  ConsumerState<ComplaintReviewScreen> createState() => _ComplaintReviewScreenState();
}

class _ComplaintReviewScreenState extends ConsumerState<ComplaintReviewScreen> {
  String _currentLanguage = 'hi';
  late FlutterTts _flutterTts;
  bool _hasSpoken = false;

  @override
  void initState() {
    super.initState();
    _loadLanguage();
    _initTTS();
    // Speak review after first frame
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_hasSpoken) {
        _speakReview();
        _hasSpoken = true;
      }
    });
  }

  Future<void> _loadLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _currentLanguage = prefs.getString(AppConstants.keyPreferredLanguage) ?? 'hi';
    });
  }

  Future<void> _initTTS() async {
    _flutterTts = FlutterTts();
    await _flutterTts.setLanguage('hi-IN');
    await _flutterTts.setSpeechRate(0.45);
    await _flutterTts.setVolume(1.0);
    await _flutterTts.setPitch(1.0);
  }

  Future<void> _speakReview() async {
    final category = AppConstants.complaintCategories
        .firstWhere((c) => c.id == widget.categoryId);

    String text;
    switch (_currentLanguage) {
      case 'hi':
        text = 'आपकी शिकायत ${category.nameHi} के बारे में है। स्थान ${widget.locationName} है। ${widget.description != null ? 'विवरण: ${widget.description}' : ''} क्या सब सही है?';
        break;
      case 'en':
        text = 'Your complaint is about ${category.name}. Location is ${widget.locationName}. ${widget.description != null ? 'Details: ${widget.description}' : ''} Is everything correct?';
        break;
      case 'bho':
        text = 'रउर शिकायत ${category.nameBho} के बारे में बा। स्थान ${widget.locationName} बा। ${widget.description != null ? 'विवरण: ${widget.description}' : ''} सब सही बा?';
        break;
      case 'mai':
        text = 'अपन शिकायत ${category.nameMai} के बारे में अछि। स्थान ${widget.locationName} अछि। ${widget.description != null ? 'विवरण: ${widget.description}' : ''} सब सही अछि?';
        break;
      default:
        text = 'Aapki complaint ${category.name} ke baare mein hai. Location ${widget.locationName} hai. ${widget.description != null ? 'Details: ${widget.description}' : ''} Kya sab sahi hai?';
    }

    try {
      await _flutterTts.speak(text);
    } catch (e) {
      Logger.error('TTS review failed', e);
    }
  }

  @override
  void dispose() {
    _flutterTts.stop();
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
                            'समीक्षा करें',
                            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: AppTheme.textPrimary,
                            ),
                          ),
                          Text(
                            'Review Complaint',
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: AppTheme.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      onPressed: _speakReview,
                      icon: Icon(Icons.volume_up_rounded, color: AppTheme.primaryOrange, size: 24),
                      tooltip: 'सुनें',
                    ),
                  ],
                ).animate().fadeIn().slideY(begin: -0.2),

                const SizedBox(height: 8),

                // Progress
                _ProgressIndicator(currentStep: 4).animate().fadeIn(delay: 100.ms),

                const SizedBox(height: 24),

                // Review Card
                Expanded(
                  child: SingleChildScrollView(
                    physics: const BouncingScrollPhysics(),
                    child: Column(
                      children: [
                        // Category
                        _ReviewSection(
                          title: 'समस्या का प्रकार',
                          titleEn: 'Problem Type',
                          icon: _getCategoryIcon(widget.categoryId),
                          iconColor: category.color,
                          child: Text(
                            category.getLocalizedName(_currentLanguage),
                            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: AppTheme.textPrimary,
                            ),
                          ),
                        ).animate().fadeIn(delay: 200.ms).slideX(begin: -0.2),

                        const SizedBox(height: 16),

                        // Location
                        _ReviewSection(
                          title: 'स्थान',
                          titleEn: 'Location',
                          icon: Icons.location_on_rounded,
                          iconColor: AppTheme.infoBlue,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                widget.locationName,
                                style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                                  color: AppTheme.textPrimary,
                                ),
                              ),
                              if (widget.latitude != null && widget.longitude != null) ...[
                                const SizedBox(height: 4),
                                Text(
                                  'Lat: ${widget.latitude!.toStringAsFixed(6)}, Lng: ${widget.longitude!.toStringAsFixed(6)}',
                                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                    color: AppTheme.textHint,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ).animate().fadeIn(delay: 300.ms).slideX(begin: 0.2),

                        const SizedBox(height: 16),

                        // Description
                        if (widget.description != null && widget.description!.isNotEmpty)
                          _ReviewSection(
                            title: 'विवरण',
                            titleEn: 'Description',
                            icon: Icons.description_rounded,
                            iconColor: AppTheme.successGreen,
                            child: Text(
                              widget.description!,
                              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                                color: AppTheme.textPrimary,
                                height: 1.5,
                              ),
                            ),
                          ).animate().fadeIn(delay: 400.ms).slideX(begin: -0.2),

                        const SizedBox(height: 16),

                        // Photo
                        if (widget.imageFile != null)
                          _ReviewSection(
                            title: 'फोटो',
                            titleEn: 'Photo',
                            icon: Icons.photo_rounded,
                            iconColor: AppTheme.warningOrange,
                            child: Container(
                              width: double.infinity,
                              height: 180,
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(12),
                                image: DecorationImage(
                                  image: FileImage(widget.imageFile!),
                                  fit: BoxFit.cover,
                                ),
                                boxShadow: AppTheme.cardShadow,
                              ),
                            ),
                          ).animate().fadeIn(delay: 500.ms).slideX(begin: 0.2),

                        const SizedBox(height: 16),

                        // Demo Notice
                        Container(
                          width: double.infinity,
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
                                  'यह एक डेमो शिकायत है। वास्तविक सरकारी विभाग को नहीं भेजी जाएगी।',
                                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                    color: AppTheme.warningOrange,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ).animate().fadeIn(delay: 600.ms).slideY(begin: 0.2),
                      ],
                    ),
                  ),
                ),

                // Confirm Button
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: _submit,
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 18),
                      backgroundColor: AppTheme.primaryOrange,
                    ),
                    child: Text(
                      'पुष्टि करें और सबमिट करें',
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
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

  void _submit() {
    context.push('/submission-confirmation', extra: {
      'categoryId': widget.categoryId,
      'locationName': widget.locationName,
      'latitude': widget.latitude,
      'longitude': widget.longitude,
      'description': widget.description,
      'imageFile': widget.imageFile,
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

class _ReviewSection extends StatelessWidget {
  final String title;
  final String titleEn;
  final IconData icon;
  final Color iconColor;
  final Widget child;

  const _ReviewSection({
    required this.title,
    required this.titleEn,
    required this.icon,
    required this.iconColor,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.surfaceWhite,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.dividerColor),
        boxShadow: AppTheme.cardShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [iconColor.withOpacity(0.2), iconColor.withOpacity(0.05)],
                  ),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, color: iconColor, size: 20),
              ),
              const SizedBox(width: 12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppTheme.textPrimary,
                    ),
                  ),
                  Text(
                    titleEn,
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: AppTheme.textHint,
                      fontSize: 10,
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 16),
          child,
        ],
      ),
    );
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