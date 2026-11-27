import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart'
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:smooth_page_indicator/smooth_page_indicator.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/services/initialization_service.dart';
import '../../../../core/utils/logger.dart';

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  final PageController _pageController = PageController();
  int _currentPage = 0;

  final List<OnboardingPage> _pages = [
    OnboardingPage(
      title: 'आवाज़ से शिकायत',
      titleEn: 'Voice Complaints',
      description: 'बस बोलें और आपकी शिकायत दर्ज हो जाए।\nकोई फॉर्म भरने की जरूरत नहीं।',
      descriptionEn: 'Just speak and your complaint is registered.\nNo forms to fill.',
      icon: Icons.mic_rounded,
      illustration: 'voice_complaint',
      color: AppTheme.primaryOrange,
    ),
    OnboardingPage(
      title: 'अपनी भाषा में बात करें',
      titleEn: 'Speak Your Language',
      description: 'हिंदी, भोजपुरी, मैथिली या हिंग्लिश में\nबात करें - जैसे आप रोज़ बोलते हैं।',
      descriptionEn: 'Speak in Hindi, Bhojpuri, Maithili, or Hinglish\n- just like you do every day.',
      icon: Icons.translate_rounded,
      illustration: 'languages',
      color: AppTheme.infoBlue,
    ),
    OnboardingPage(
      title: 'चार मुख्य सेवाएं',
      titleEn: 'Four Key Services',
      description: 'सड़क, स्ट्रीटलाइट, पानी और कचरा -\nइन सभी की शिकायत एक जगह।',
      descriptionEn: 'Roads, streetlights, water & garbage -\nall complaints in one place.',
      icon: Icons.dashboard_rounded,
      illustration: 'services',
      color: AppTheme.successGreen,
    ),
    OnboardingPage(
      title: 'ट्रैक करें अपनी शिकायत',
      titleEn: 'Track Your Complaint',
      description: 'शिकायत नंबर से कभी भी स्टेटस देखें।\nसमाधान तक की पूरी जानकारी।',
      descriptionEn: 'Check status anytime with complaint number.\nFull updates till resolution.',
      icon: Icons.track_changes_rounded,
      illustration: 'tracking',
      color: AppTheme.warningOrange,
    ),
  ];

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  void _nextPage() {
    if (_currentPage < _pages.length - 1) {
      _pageController.nextPage(
        duration: AppConstants.mediumAnimation,
        curve: Curves.easeInOutCubic,
      );
    } else {
      _completeOnboarding();
    }
  }

  Future<void> _completeOnboarding() async {
    await InitializationService.setOnboardingComplete(true);
    if (mounted) {
      context.go('/language-selection');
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
          child: Column(
            children: [
              // Skip button
              Align(
                alignment: Alignment.topRight,
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: TextButton(
                    onPressed: _completeOnboarding,
                    child: Text(
                      'Skip',
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        color: AppTheme.textSecondary,
                      ),
                    ),
                  ).animate().fadeIn(delay: 200.ms),
                ),
              ),

              // Page View
              Expanded(
                child: PageView.builder(
                  controller: _pageController,
                  itemCount: _pages.length,
                  onPageChanged: (index) {
                    setState(() => _currentPage = index);
                  },
                  itemBuilder: (context, index) {
                    final page = _pages[index];
                    return _OnboardingPageWidget(page: page)
                        .animate()
                        .fadeIn(duration: 500.ms)
                        .slideX(begin: index > _currentPage ? 0.3 : -0.3, end: 0);
                  },
                ),
              ),

              // Page Indicator
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 24),
                child: AnimatedSmoothIndicator(
                  activeIndex: _currentPage,
                  count: _pages.length,
                  effect: ExpandingDotsEffect(
                    activeDotColor: AppTheme.primaryOrange,
                    dotColor: AppTheme.dividerColor,
                    dotHeight: 8,
                    dotWidth: 8,
                    expansionFactor: 3,
                    spacing: 8,
                  ),
                ),
              ),

              // Next/Get Started Button
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
                child: SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: _nextPage,
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 18),
                      backgroundColor: _pages[_currentPage].color,
                    ),
                    child: Text(
                      _currentPage == _pages.length - 1 ? 'शुरू करें' : 'आगे',
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        color: Colors.white,
                        fontSize: 16,
                      ),
                    ),
                  ),
                ).animate().fadeIn(delay: 300.ms).slideY(begin: 0.2),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class OnboardingPage {
  final String title;
  final String titleEn;
  final String description;
  final String descriptionEn;
  final IconData icon;
  final String illustration;
  final Color color;

  const OnboardingPage({
    required this.title,
    required this.titleEn,
    required this.description,
    required this.descriptionEn,
    required this.icon,
    required this.illustration,
    required this.color,
  });
}

class _OnboardingPageWidget extends StatelessWidget {
  final OnboardingPage page;

  const _OnboardingPageWidget({required this.page});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 32),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          // Illustration Container
          Container(
            width: 280,
            height: 280,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  page.color.withOpacity(0.15),
                  page.color.withOpacity(0.05),
                ],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(40),
              border: Border.all(
                color: page.color.withOpacity(0.3),
                width: 2,
              ),
            ),
            child: Center(
              child: Icon(
                page.icon,
                size: 120,
                color: page.color,
              ),
            ),
          ).animate().scale(duration: 600.ms, curve: Curves.elasticOut),

          const SizedBox(height: 40),

          // Title
          Text(
            page.title,
            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
              fontWeight: FontWeight.w700,
              color: AppTheme.textPrimary,
            ),
            textAlign: TextAlign.center,
          ).animate().fadeIn(delay: 200.ms).slideY(begin: 0.2),

          const SizedBox(height: 8),

          Text(
            page.titleEn,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
              color: page.color,
              fontWeight: FontWeight.w500,
            ),
            textAlign: TextAlign.center,
          ).animate().fadeIn(delay: 300.ms).slideY(begin: 0.2),

          const SizedBox(height: 24),

          // Description
          Text(
            page.description,
            style: Theme.of(context).textTheme.bodyLarge?.copyWith(
              color: AppTheme.textSecondary,
              height: 1.6,
            ),
            textAlign: TextAlign.center,
          ).animate().fadeIn(delay: 400.ms).slideY(begin: 0.2),

          const SizedBox(height: 8),

          Text(
            page.descriptionEn,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: AppTheme.textHint,
              height: 1.5,
            ),
            textAlign: TextAlign.center,
          ).animate().fadeIn(delay: 500.ms).slideY(begin: 0.2),
        ],
      ),
    );
  }
}