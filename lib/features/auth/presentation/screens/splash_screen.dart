import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/services/initialization_service.dart';
import '../../../../core/utils/logger.dart';

class SplashScreen extends ConsumerStatefulWidget {
  const SplashScreen({super.key});

  @override
  ConsumerState<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<SplashScreen> with TickerProviderStateMixin {
  late AnimationController _logoController;
  late AnimationController _textController;
  late AnimationController _pulseController;

  @override
  void initState() {
    super.initState();
    _logoController = AnimationController(
      duration: const Duration(milliseconds: 1200),
      vsync: this,
    );
    _textController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );
    _pulseController = AnimationController(
      duration: const Duration(milliseconds: 1500),
      vsync: this,
    )..repeat(reverse: true);

    _initializeApp();
  }

  Future<void> _initializeApp() async {
    try {
      // Start animations
      _logoController.forward();
      await Future.delayed(const Duration(milliseconds: 400));
      _textController.forward();

      // Wait for minimum splash duration
      await Future.delayed(const Duration(milliseconds: 2000));

      // Initialize services
      await InitializationService.initialize();

      // Check onboarding status
      if (!mounted) return;
      final prefs = await InitializationService.getUserData();
      final onboardingComplete = prefs['userId'] != null;

      if (!mounted) return;
      if (onboardingComplete) {
        context.go('/home');
      } else {
        context.go('/onboarding');
      }
    } catch (e, stackTrace) {
      Logger.error('Splash initialization failed', e, stackTrace);
      if (mounted) {
        context.go('/onboarding');
      }
    }
  }

  @override
  void dispose() {
    _logoController.dispose();
    _textController.dispose();
    _pulseController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: AppTheme.backgroundGradient,
        ),
        child: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              // Logo with pulse animation
              AnimatedBuilder(
                animation: _pulseController,
                builder: (context, child) {
                  return Transform.scale(
                    scale: 1.0 + (_pulseController.value * 0.05),
                    child: Container(
                      width: 140,
                      height: 140,
                      decoration: BoxDecoration(
                        gradient: AppTheme.primaryGradient,
                        borderRadius: BorderRadius.circular(35),
                        boxShadow: AppTheme.elevatedShadow,
                      ),
                      child: Center(
                        child: Icon(
                          Icons.mic_rounded,
                          size: 70,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  );
                },
              ).animate(controller: _logoController)
                .scale(duration: 800.ms, curve: Curves.elasticOut)
                .fadeIn(duration: 600.ms),

              const SizedBox(height: 32),

              // App Name
              Text(
                AppConstants.appName,
                style: Theme.of(context).textTheme.displaySmall?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: AppTheme.textPrimary,
                  letterSpacing: -0.5,
                ),
              ).animate(controller: _textController)
                .fadeIn(duration: 500.ms, delay: 200.ms)
                .slideY(begin: 0.3, end: 0, duration: 500.ms, curve: Curves.easeOutCubic),

              const SizedBox(height: 8),

              // Tagline
              Text(
                AppConstants.appTagline,
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  color: AppTheme.primaryOrange,
                  fontWeight: FontWeight.w500,
                ),
              ).animate(controller: _textController)
                .fadeIn(duration: 500.ms, delay: 400.ms)
                .slideY(begin: 0.3, end: 0, duration: 500.ms, curve: Curves.easeOutCubic),

              const SizedBox(height: 48),

              // Loading indicator
              SizedBox(
                width: 40,
                height: 40,
                child: CircularProgressIndicator(
                  valueColor: AlwaysStoppedAnimation<Color>(AppTheme.primaryOrange),
                  strokeWidth: 3,
                ),
              ).animate(controller: _textController)
                .fadeIn(duration: 400.ms, delay: 800.ms)
                .scale(delay: 800.ms),

              const SizedBox(height: 16),

              // Loading text
              Text(
                'तैयार हो रहा है...',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppTheme.textHint,
                ),
              ).animate(controller: _textController)
                .fadeIn(duration: 400.ms, delay: 1000.ms),
            ],
          ),
        ),
      ),
    );
  }
}