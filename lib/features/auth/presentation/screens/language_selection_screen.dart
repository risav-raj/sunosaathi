import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/services/initialization_service.dart';
import '../../../../core/utils/logger.dart';

class LanguageSelectionScreen extends ConsumerStatefulWidget {
  const LanguageSelectionScreen({super.key});

  @override
  ConsumerState<LanguageSelectionScreen> createState() => _LanguageSelectionScreenState();
}

class _LanguageSelectionScreenState extends ConsumerState<LanguageSelectionScreen> {
  String _selectedLanguage = 'hi';
  bool _isLoading = false;

  final List<LanguageOption> _languages = [
    LanguageOption(
      code: 'hi',
      name: 'हिंदी',
      nameEn: 'Hindi',
      flag: '🇮🇳',
      color: const Color(0xFFFF6B35),
      sampleText: 'नमस्ते! मैं आपकी कैसे मदद कर सकता हूँ?',
      sampleTextEn: 'Namaste! How can I help you?',
    ),
    LanguageOption(
      code: 'en',
      name: 'English',
      nameEn: 'English',
      flag: '🇬🇧',
      color: const Color(0xFF2196F3),
      sampleText: 'Hello! How can I help you today?',
      sampleTextEn: 'Hello! How can I help you today?',
    ),
    LanguageOption(
      code: 'bho',
      name: 'भोजपुरी',
      nameEn: 'Bhojpuri',
      flag: '🇮🇳',
      color: const Color(0xFF4CAF50),
      sampleText: 'नमस्कार! हम कइसन मदद कर सकत बानी?',
      sampleTextEn: 'Namaskar! How can I help you?',
    ),
    LanguageOption(
      code: 'mai',
      name: 'मैथिली',
      nameEn: 'Maithili',
      flag: '🇮🇳',
      color: const Color(0xFF9C27B0),
      sampleText: 'प्रणाम! हम कइसन सहयोग कर सकैत अछि?',
      sampleTextEn: 'Pranam! How can I help?',
    ),
    LanguageOption(
      code: 'hinglish',
      name: 'Hinglish',
      nameEn: 'Hinglish',
      flag: '🇮🇳',
      color: const Color(0xFFFF9800),
      sampleText: 'Namaste! Main aapki kaise help kar sakta hoon?',
      sampleTextEn: 'Namaste! How can I help you?',
    ),
  ];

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
                  onPressed: () => context.go('/onboarding'),
                  icon: Icon(Icons.arrow_back_rounded, color: AppTheme.textPrimary, size: 28),
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(),
                ).animate().fadeIn().slideX(begin: -0.2),

                const SizedBox(height: 8),

                // Header
                Text(
      'अपनी भाषा चुनें',
      style: Theme.of(context).textTheme.headlineMedium?.copyWith(
        fontWeight: FontWeight.w700,
        color: AppTheme.textPrimary,
      ),
    ).animate().fadeIn(delay: 100.ms).slideY(begin: 0.2),

                const SizedBox(height: 4),

                Text(
      'Choose your language',
      style: Theme.of(context).textTheme.bodyLarge?.copyWith(
        color: AppTheme.textSecondary,
      ),
    ).animate().fadeIn(delay: 150.ms).slideY(begin: 0.2),

                const SizedBox(height: 32),

                // Language List
                Expanded(
                  child: ListView.separated(
                    itemCount: _languages.length,
                    separatorBuilder: (context, index) => const SizedBox(height: 12),
                    itemBuilder: (context, index) {
                      final language = _languages[index];
                      final isSelected = _selectedLanguage == language.code;
                      return _LanguageCard(
                        language: language,
                        isSelected: isSelected,
                        onTap: () {
                          setState(() => _selectedLanguage = language.code);
                        },
                      ).animate().fadeIn(delay: (200 + index * 80).ms).slideX(begin: 0.2);
                    },
                  ),
                ),

                const SizedBox(height: 24),

                // Continue Button
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: _isLoading ? null : _saveLanguage,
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
                  'आप बाद में सेटिंग्स से भाषा बदल सकते हैं',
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

  Future<void> _saveLanguage() async {
    setState(() => _isLoading = true);
    try {
      await InitializationService.setPreferredLanguage(_selectedLanguage);
      if (mounted) {
        context.go('/permissions');
      }
    } catch (e) {
      Logger.error('Failed to save language', e);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('भाषा सेव करने में समस्या आई। पुनः प्रयास करें।')),
        );
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }
}

class LanguageOption {
  final String code;
  final String name;
  final String nameEn;
  final String flag;
  final Color color;
  final String sampleText;
  final String sampleTextEn;

  const LanguageOption({
    required this.code,
    required this.name,
    required this.nameEn,
    required this.flag,
    required this.color,
    required this.sampleText,
    required this.sampleTextEn,
  });
}

class _LanguageCard extends StatelessWidget {
  final LanguageOption language;
  final bool isSelected;
  final VoidCallback onTap;

  const _LanguageCard({
    required this.language,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: AppConstants.shortAnimation,
        curve: Curves.easeInOutCubic,
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: AppTheme.surfaceWhite,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: isSelected ? language.color : AppTheme.dividerColor,
            width: isSelected ? 3 : 1.5,
          ),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: language.color.withOpacity(0.2),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ]
              : AppTheme.cardShadow,
        ),
        child: Row(
          children: [
            // Flag & Color indicator
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [language.color.withOpacity(0.2), language.color.withOpacity(0.05)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Center(
                child: Text(language.flag, style: const TextStyle(fontSize: 28)),
              ),
            ),

            const SizedBox(width: 16),

            // Language Info
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    language.name,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppTheme.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    language.nameEn,
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: AppTheme.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    language.sampleText,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: language.color,
                      fontStyle: FontStyle.italic,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),

            // Selection Indicator
            AnimatedContainer(
              duration: AppConstants.shortAnimation,
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color: isSelected ? language.color : Colors.transparent,
                border: Border.all(
                  color: isSelected ? language.color : AppTheme.textHint,
                  width: 2,
                ),
                shape: BoxShape.circle,
              ),
              child: isSelected
                  ? Icon(Icons.check_rounded, color: Colors.white, size: 18)
                  : null,
            ),
          ],
        ),
      ),
    );
  }
}