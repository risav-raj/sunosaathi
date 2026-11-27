import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../features/auth/presentation/screens/splash_screen.dart';
import '../../features/auth/presentation/screens/onboarding_screen.dart';
import '../../features/auth/presentation/screens/language_selection_screen.dart';
import '../../features/auth/presentation/screens/permissions_screen.dart';
import '../../features/home/presentation/screens/home_screen.dart';
import '../../features/voice_assistant/presentation/screens/voice_assistant_screen.dart';
import '../../features/complaints/presentation/screens/complaint_category_screen.dart';
import '../../features/complaints/presentation/screens/location_confirmation_screen.dart';
import '../../features/complaints/presentation/screens/photo_evidence_screen.dart';
import '../../features/complaints/presentation/screens/complaint_review_screen.dart';
import '../../features/complaints/presentation/screens/submission_confirmation_screen.dart';
import '../../features/complaints/presentation/screens/my_complaints_screen.dart';
import '../../features/complaints/presentation/screens/complaint_details_screen.dart';
import '../../features/complaints/presentation/screens/complaint_tracking_screen.dart';
import '../../features/profile/presentation/screens/profile_screen.dart';
import '../../features/profile/presentation/screens/settings_screen.dart';
import '../../features/profile/presentation/screens/help_support_screen.dart';
import '../../features/profile/presentation/screens/privacy_policy_screen.dart';
import '../../features/profile/presentation/screens/terms_conditions_screen.dart';
import '../../features/profile/presentation/screens/about_screen.dart';
import '../../features/admin/presentation/screens/admin_login_screen.dart';
import '../../features/admin/presentation/screens/admin_dashboard_screen.dart';
import '../../features/admin/presentation/screens/complaint_management_screen.dart';
import '../../features/admin/presentation/screens/analytics_dashboard_screen.dart';
import '../../features/admin/presentation/screens/admin_users_screen.dart';
import '../../features/admin/presentation/screens/admin_settings_screen.dart';
import '../../core/utils/logger.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/splash',
    debugLogDiagnostics: true,
    redirect: (context, state) {
      // Add authentication redirects here if needed
      return null;
    },
    routes: [
      // Splash & Onboarding
      GoRoute(
        path: '/splash',
        name: 'splash',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: '/onboarding',
        name: 'onboarding',
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(
        path: '/language-selection',
        name: 'languageSelection',
        builder: (context, state) => const LanguageSelectionScreen(),
      ),
      GoRoute(
        path: '/permissions',
        name: 'permissions',
        builder: (context, state) => const PermissionsScreen(),
      ),

      // Main App Shell
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) => HomeScreen(navigationShell: navigationShell),
        branches: [
          // Home Branch
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/home',
                name: 'home',
                builder: (context, state) => const HomeScreenContent(),
              ),
              GoRoute(
                path: '/voice-assistant',
                name: 'voiceAssistant',
                builder: (context, state) => const VoiceAssistantScreen(),
              ),
            ],
          ),
          // My Complaints Branch
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/my-complaints',
                name: 'myComplaints',
                builder: (context, state) => const MyComplaintsScreen(),
              ),
              GoRoute(
                path: '/complaint-details/:complaintId',
                name: 'complaintDetails',
                builder: (context, state) => ComplaintDetailsScreen(
                  complaintId: state.pathParameters['complaintId']!,
                ),
              ),
              GoRoute(
                path: '/complaint-tracking/:complaintId',
                name: 'complaintTracking',
                builder: (context, state) => ComplaintTrackingScreen(
                  complaintId: state.pathParameters['complaintId']!,
                ),
              ),
            ],
          ),
          // Profile Branch
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/profile',
                name: 'profile',
                builder: (context, state) => const ProfileScreen(),
              ),
              GoRoute(
                path: '/settings',
                name: 'settings',
                builder: (context, state) => const SettingsScreen(),
              ),
              GoRoute(
                path: '/help-support',
                name: 'helpSupport',
                builder: (context, state) => const HelpSupportScreen(),
              ),
              GoRoute(
                path: '/privacy-policy',
                name: 'privacyPolicy',
                builder: (context, state) => const PrivacyPolicyScreen(),
              ),
              GoRoute(
                path: '/terms-conditions',
                name: 'termsConditions',
                builder: (context, state) => const TermsConditionsScreen(),
              ),
              GoRoute(
                path: '/about',
                name: 'about',
                builder: (context, state) => const AboutScreen(),
              ),
            ],
          ),
        ],
      ),

      // Complaint Flow (accessible from voice assistant)
      GoRoute(
        path: '/complaint-category',
        name: 'complaintCategory',
        builder: (context, state) => const ComplaintCategoryScreen(),
      ),
      GoRoute(
        path: '/location-confirmation',
        name: 'locationConfirmation',
        builder: (context, state) => const LocationConfirmationScreen(),
      ),
      GoRoute(
        path: '/photo-evidence',
        name: 'photoEvidence',
        builder: (context, state) => const PhotoEvidenceScreen(),
      ),
      GoRoute(
        path: '/complaint-review',
        name: 'complaintReview',
        builder: (context, state) => const ComplaintReviewScreen(),
      ),
      GoRoute(
        path: '/submission-confirmation',
        name: 'submissionConfirmation',
        builder: (context, state) => const SubmissionConfirmationScreen(),
      ),

      // Admin Routes
      GoRoute(
        path: '/admin/login',
        name: 'adminLogin',
        builder: (context, state) => const AdminLoginScreen(),
      ),
      GoRoute(
        path: '/admin/dashboard',
        name: 'adminDashboard',
        builder: (context, state) => const AdminDashboardScreen(),
      ),
      GoRoute(
        path: '/admin/complaints',
        name: 'adminComplaints',
        builder: (context, state) => const ComplaintManagementScreen(),
      ),
      GoRoute(
        path: '/admin/analytics',
        name: 'adminAnalytics',
        builder: (context, state) => const AnalyticsDashboardScreen(),
      ),
      GoRoute(
        path: '/admin/users',
        name: 'adminUsers',
        builder: (context, state) => const AdminUsersScreen(),
      ),
      GoRoute(
        path: '/admin/settings',
        name: 'adminSettings',
        builder: (context, state) => const AdminSettingsScreen(),
      ),

      // Error/Offline
      GoRoute(
        path: '/offline',
        name: 'offline',
        builder: (context, state) => const OfflineScreen(),
      ),
    ],
    errorBuilder: (context, state) => ErrorScreen(error: state.error.toString()),
  );
});

class ErrorScreen extends StatelessWidget {
  final String error;

  const ErrorScreen({super.key, required this.error});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.error_outline, size: 64, color: Theme.of(context).colorScheme.error),
              const SizedBox(height: 16),
              Text(
                'Something went wrong',
                style: Theme.of(context).textTheme.headlineSmall,
              ),
              const SizedBox(height: 8),
              Text(
                error,
                style: Theme.of(context).textTheme.bodyMedium,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: () => context.go('/home'),
                child: const Text('Go Home'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class OfflineScreen extends StatelessWidget {
  const OfflineScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.wifi_off, size: 80, color: Theme.of(context).colorScheme.primary),
              const SizedBox(height: 24),
              Text(
                'You\'re Offline',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 12),
              Text(
                'No internet connection detected. Some features may not work.\nYour drafts are saved locally and will sync when online.',
                style: Theme.of(context).textTheme.bodyLarge,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 32),
              ElevatedButton.icon(
                onPressed: () => context.go('/home'),
                icon: const Icon(Icons.home),
                label: const Text('Continue Offline'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}