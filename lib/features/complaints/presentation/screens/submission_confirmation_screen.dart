import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:uuid/uuid.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/logger.dart';

class SubmissionConfirmationScreen extends ConsumerStatefulWidget {
  final String categoryId;
  final String locationName;
  final double? latitude;
  final double? longitude;
  final String? description;
  final File? imageFile;
  final String? complaintId;

  const SubmissionConfirmationScreen({
    super.key,
    required this.categoryId,
    required this.locationName,
    this.latitude,
    this.longitude,
    this.description,
    this.imageFile,
    this.complaintId,
  });

  @override
  ConsumerState<SubmissionConfirmationScreen> createState() => _SubmissionConfirmationScreenState();
}

class _SubmissionConfirmationScreenState extends ConsumerState<SubmissionConfirmationScreen>
    with TickerProviderStateMixin {
  late String _complaintId;
  late FlutterTts _flutterTts;
  late AnimationController _successController;
  late AnimationController _pulseController;
  String _currentLanguage = 'hi';
  bool _hasSpoken = false;

  @override
  void initState() {
    super.initState();
    _complaintId = widget.complaintId ?? _generateComplaintId();
    _loadLanguage();
    _initAnimations();
    _initTTS();
    _saveComplaintLocally();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_hasSpoken) {
        _speakConfirmation();
        _hasSpoken = true;
      }
    });
  }

  String _generateComplaintId() {
    final timestamp = DateTime.now().millisecondsSinceEpoch.toString().substring(8);
    return 'SS-2026-$timestamp';
  }

  Future<void> _loadLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _currentLanguage = prefs.getString(AppConstants.keyPreferredLanguage) ?? 'hi';
    });
  }

  void _initAnimations() {
    _successController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    )..forward();

    _pulseController = AnimationController(
      duration: const Duration(milliseconds: 1500),
      vsync: this,
    )..repeat(reverse: true);
  }

  Future<void> _initTTS() async {
    _flutterTts = FlutterTts();
    await _flutterTts.setLanguage('hi-IN');
    await _flutterTts.setSpeechRate(0.45);
    await _flutterTts.setVolume(1.0);
    await _flutterTts.setPitch(1.0);
  }

  Future<void> _speakConfirmation() async {
    final category = AppConstants.complaintCategories
        .firstWhere((c) => c.id == widget.categoryId);

    String text;
    switch (_currentLanguage) {
      case 'hi':
        text = 'धन्यवाद! आपकी डेमो शिकायत सफलतापूर्वक दर्ज हो गई है। आपका शिकायत नंबर $_complaintId है। यह एक डेमो है।';
        break;
      case 'en':
        text = 'Thank you! Your demo complaint has been registered successfully. Your complaint number is $_complaintId. This is a demo.';
        break;
      case 'bho':
        text = 'धन्यवाद! रउर डेमो शिकायत दर्ज भइल। रउर शिकायत नंबर $_complaintId बा। ई डेमो बा।';
        break;
      case 'mai':
        text = 'धन्यवाद! अपन डेमो शिकायत दर्ज भएल। अपन शिकायत नंबर $_complaintId अछि। ई डेमो अछि।';
        break;
      default:
        text = 'Dhanyavaad! Aapki demo complaint register ho gayi. Aapka complaint number $_complaintId hai. Ye demo hai.';
    }

    try {
      await _flutterTts.speak(text);
    } catch (e) {
      Logger.error('TTS confirmation failed', e);
    }
  }

  Future<void> _saveComplaintLocally() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final pendingComplaints = prefs.getStringList(AppConstants.keyPendingComplaints) ?? [];

      final complaintData = {
        'complaintId': _complaintId,
        'categoryId': widget.categoryId,
        'locationName': widget.locationName,
        'latitude': widget.latitude,
        'longitude': widget.longitude,
        'description': widget.description,
        'hasImage': widget.imageFile != null,
        'status': 'submitted',
        'isDemo': true,
        'timestamp': DateTime.now().toIso8601String(),
      };

      pendingComplaints.add(complaintData.toString());
      await prefs.setStringList(AppConstants.keyPendingComplaints, pendingComplaints);
      await prefs.setString(AppConstants.keyLastComplaintId, _complaintId);

      Logger.info('Complaint saved locally: $_complaintId');
    } catch (e) {
      Logger.error('Failed to save complaint locally', e);
    }
  }

  @override
  void dispose() {
    _successController.dispose();
    _pulseController.dispose();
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
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                // Close button
                Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    IconButton(
                      onPressed: () => context.go('/home'),
                      icon: Icon(Icons.close_rounded, color: AppTheme.textHint, size: 24),
                    ),
                  ],
                ),

                const Spacer(),

                // Success Animation
                AnimatedBuilder(
                  animation: _pulseController,
                  builder: (context, child) {
                    return Transform.scale(
                      scale: 1.0 + (_pulseController.value * 0.08),
                      child: Container(
                        width: 160,
                        height: 160,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [AppTheme.successGreen, AppTheme.successGreen.withOpacity(0.7)],
                          ),
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                              color: AppTheme.successGreen.withOpacity(0.4),
                              blurRadius: 40,
                              offset: const Offset(0, 8),
                              spreadRadius: 8,
                            ),
                          ],
                        ),
                        child: Center(
                          child: Icon(
                            Icons.check_rounded,
                            color: Colors.white,
                            size: 80,
                          ),
                        ),
                      ),
                    );
                  },
                ).animate(controller: _successController)
                  .scale(duration: 600.ms, curve: Curves.elasticOut)
                  .fadeIn(duration: 400.ms),

                const SizedBox(height: 32),

                // Success Title
                Text(
                  'शिकायत दर्ज हो गई!',
                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: AppTheme.textPrimary,
                  ),
                  textAlign: TextAlign.center,
                ).animate().fadeIn(delay: 300.ms).slideY(begin: 0.2),

                const SizedBox(height: 8),

                Text(
                  'Complaint Registered Successfully',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    color: AppTheme.successGreen,
                    fontWeight: FontWeight.w500,
                  ),
                  textAlign: TextAlign.center,
                ).animate().fadeIn(delay: 400.ms).slideY(begin: 0.2),

                const SizedBox(height: 24),

                // Complaint ID Card
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        AppTheme.primaryOrange.withOpacity(0.15),
                        AppTheme.primaryOrangeLight.withOpacity(0.05),
                      ],
                    ),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: AppTheme.primaryOrange.withOpacity(0.3), width: 2),
                    boxShadow: [
                      BoxShadow(
                        color: AppTheme.primaryOrange.withOpacity(0.1),
                        blurRadius: 20,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.confirmation_number_rounded, color: AppTheme.primaryOrange, size: 24),
                          const SizedBox(width: 8),
                          Text(
                            'शिकायत नंबर',
                            style: Theme.of(context).textTheme.labelLarge?.copyWith(
                              color: AppTheme.primaryOrange,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Text(
                        _complaintId,
                        style: Theme.of(context).textTheme.displaySmall?.copyWith(
                          fontWeight: FontWeight.w800,
                          color: AppTheme.primaryOrange,
                          letterSpacing: 2,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                        decoration: BoxDecoration(
                          color: AppTheme.warningOrange.withOpacity(0.15),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          'डेमो मोड - वास्तविक नहीं',
                          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: AppTheme.warningOrange,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ).animate().fadeIn(delay: 500.ms).slideY(begin: 0.3).scale(delay: 500.ms),

                const SizedBox(height: 24),

                // Summary
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: AppTheme.surfaceWhite,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppTheme.dividerColor),
                    boxShadow: AppTheme.cardShadow,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'सारांश',
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppTheme.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 16),
                      _SummaryRow(
                        label: 'समस्या',
                        value: category.getLocalizedName(_currentLanguage),
                        icon: _getCategoryIcon(widget.categoryId),
                        iconColor: category.color,
                      ),
                      const SizedBox(height: 12),
                      _SummaryRow(
                        label: 'स्थान',
                        value: widget.locationName,
                        icon: Icons.location_on_rounded,
                        iconColor: AppTheme.infoBlue,
                      ),
                      if (widget.description != null && widget.description!.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        _SummaryRow(
                          label: 'विवरण',
                          value: widget.description!,
                          icon: Icons.description_rounded,
                          iconColor: AppTheme.successGreen,
                        ),
                      ],
                      if (widget.imageFile != null) ...[
                        const SizedBox(height: 12),
                        _SummaryRow(
                          label: 'फोटो',
                          value: 'जोड़ा गया',
                          icon: Icons.photo_rounded,
                          iconColor: AppTheme.warningOrange,
                        ),
                      ],
                    ],
                  ),
                ).animate().fadeIn(delay: 600.ms).slideY(begin: 0.2),

                const SizedBox(height: 24),

                // Next Steps
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: AppTheme.infoBlue.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppTheme.infoBlue.withOpacity(0.3)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(Icons.info_rounded, color: AppTheme.infoBlue, size: 24),
                          const SizedBox(width: 8),
                          Text(
                            'आगे क्या होगा?',
                            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: AppTheme.infoBlue,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      _NextStepItem(
                        step: '1',
                        text: 'शिकायत नंबर $_complaintId सेव कर लें',
                      ),
                      _NextStepItem(
                        step: '2',
                        text: '"मेरी शिकायतें" में स्टेटस देखें',
                      ),
                      _NextStepItem(
                        step: '3',
                        text: 'समाधान होने पर सूचना मिलेगी',
                      ),
                    ],
                  ),
                ).animate().fadeIn(delay: 700.ms).slideY(begin: 0.2),

                const Spacer(),

                // Action Buttons
                Column(
                  children: [
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: () => context.go('/home'),
                        style: ElevatedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 18),
                          backgroundColor: AppTheme.primaryOrange,
                        ),
                        child: Text(
                          'होम पर जाएं',
                          style: Theme.of(context).textTheme.labelLarge?.copyWith(
                            color: Colors.white,
                            fontSize: 16,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      child: OutlinedButton(
                        onPressed: () => context.push('/my-complaints'),
                        style: OutlinedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 16),
                        ),
                        child: Text(
                          'मेरी शिकायतें देखें',
                          style: Theme.of(context).textTheme.labelLarge?.copyWith(
                            color: AppTheme.primaryOrange,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      child: TextButton(
                        onPressed: () => context.push('/voice-assistant'),
                        child: Text(
                          'नई शिकायत दर्ज करें',
                          style: Theme.of(context).textTheme.labelLarge?.copyWith(
                            color: AppTheme.textSecondary,
                          ),
                        ),
                      ),
                    ),
                  ],
                ).animate().fadeIn(delay: 800.ms).slideY(begin: 0.2),
              ],
            ),
          ),
        ),
      ),
    );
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

class _SummaryRow extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color iconColor;

  const _SummaryRow({
    required this.label,
    required this.value,
    required this.icon,
    required this.iconColor,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 32,
          height: 32,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [iconColor.withOpacity(0.2), iconColor.withOpacity(0.05)],
            ),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Icon(icon, color: iconColor, size: 18),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: AppTheme.textHint,
                  fontWeight: FontWeight.w500,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                value,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppTheme.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _NextStepItem extends StatelessWidget {
  final String step;
  final String text;

  const _NextStepItem({
    required this.step,
    required this.text,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 24,
            height: 24,
            decoration: BoxDecoration(
              color: AppTheme.infoBlue,
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Text(
                step,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              text,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: AppTheme.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}