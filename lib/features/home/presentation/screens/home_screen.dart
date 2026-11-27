import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/logger.dart';

class HomeScreen extends ConsumerStatefulWidget {
  final StatefulNavigationShell navigationShell;

  const HomeScreen({super.key, required this.navigationShell});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: widget.navigationShell,
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: AppTheme.surfaceWhite,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.08),
              blurRadius: 20,
              offset: const Offset(0, -4),
            ),
          ],
          borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
        ),
        child: ClipRRect(
          borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
          child: NavigationBar(
            selectedIndex: widget.navigationShell.currentIndex,
            onDestinationSelected: (index) {
              widget.navigationShell.goBranch(index);
            },
            height: 72,
            labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
            destinations: [
              NavigationDestination(
                icon: Icon(Icons.home_rounded, size: 24),
                selectedIcon: Icon(Icons.home_rounded, size: 26),
                label: 'होम',
              ),
              NavigationDestination(
                icon: Icon(Icons.assignment_rounded, size: 24),
                selectedIcon: Icon(Icons.assignment_rounded, size: 26),
                label: 'मेरी शिकायतें',
              ),
              NavigationDestination(
                icon: Icon(Icons.person_rounded, size: 24),
                selectedIcon: Icon(Icons.person_rounded, size: 26),
                label: 'प्रोफाइल',
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class HomeScreenContent extends ConsumerStatefulWidget {
  const HomeScreenContent({super.key});

  @override
  ConsumerState<HomeScreenContent> createState() => _HomeScreenContentState();
}

class _HomeScreenContentState extends ConsumerState<HomeScreenContent> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: AppTheme.backgroundGradient,
        ),
        child: SafeArea(
          child: CustomScrollView(
            physics: const BouncingScrollPhysics(),
            slivers: [
              // App Bar
              SliverAppBar(
                pinned: false,
                floating: true,
                snap: true,
                backgroundColor: Colors.transparent,
                elevation: 0,
                surfaceTintColor: Colors.transparent,
                title: Row(
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        gradient: AppTheme.primaryGradient,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(Icons.mic_rounded, color: Colors.white, size: 22),
                    ),
                    const SizedBox(width: 12),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          AppConstants.appName,
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            fontWeight: FontWeight.w700,
                            color: AppTheme.textPrimary,
                          ),
                        ),
                        Text(
                          'आपका नागरिक साथी',
                          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: AppTheme.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                actions: [
                  IconButton(
                    onPressed: () => context.push('/settings'),
                    icon: Icon(Icons.settings_rounded, color: AppTheme.textPrimary, size: 24),
                  ).animate().fadeIn(),
                  const SizedBox(width: 8),
                ],
              ).animate().fadeIn(delay: 100.ms).slideY(begin: -0.2),

              // Main Content
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const SizedBox(height: 8),

                      // Greeting Card
                      _GreetingCard().animate().fadeIn(delay: 200.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Main Microphone Button
                      _MainMicrophoneButton().animate().fadeIn(delay: 300.ms).scale(delay: 300.ms),

                      const SizedBox(height: 32),

                      // Quick Actions
                      Text(
                        'त्वरित सेवाएं',
                        style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppTheme.textPrimary,
                        ),
                      ).animate().fadeIn(delay: 400.ms).slideX(begin: -0.2),

                      const SizedBox(height: 16),

                      _QuickActionsGrid().animate().fadeIn(delay: 500.ms).slideY(begin: 0.2),

                      const SizedBox(height: 32),

                      // Recent Complaints
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'हाल की शिकायतें',
                            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: AppTheme.textPrimary,
                            ),
                          ),
                          TextButton(
                            onPressed: () => context.push('/my-complaints'),
                            child: Text(
                              'सभी देखें',
                              style: Theme.of(context).textTheme.labelLarge?.copyWith(
                                color: AppTheme.primaryOrange,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ],
                      ).animate().fadeIn(delay: 600.ms).slideX(begin: -0.2),

                      const SizedBox(height: 16),

                      _RecentComplaintsList().animate().fadeIn(delay: 700.ms).slideY(begin: 0.2),

                      const SizedBox(height: 100), // Bottom padding for nav bar
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _GreetingCard extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final hour = DateTime.now().hour;
    String greeting;
    String greetingEn;

    if (hour < 12) {
      greeting = 'सुप्रभात!';
      greetingEn = 'Good Morning!';
    } else if (hour < 17) {
      greeting = 'नमस्ते!';
      greetingEn = 'Good Afternoon!';
    } else {
      greeting = 'शुभ संध्या!';
      greetingEn = 'Good Evening!';
    }

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            AppTheme.primaryOrange.withOpacity(0.15),
            AppTheme.primaryOrangeLight.withOpacity(0.05),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppTheme.primaryOrange.withOpacity(0.3), width: 1),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  greeting,
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: AppTheme.textPrimary,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  greetingEn,
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    color: AppTheme.primaryOrange,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  'आज आप कैसे मदद करना चाहेंगे?\nबस माइक्रोफोन दबाएं और बोलें।',
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: AppTheme.textSecondary,
                    height: 1.5,
                  ),
                ),
              ],
            ),
          ),
          Container(
            width: 80,
            height: 80,
            decoration: BoxDecoration(
              gradient: AppTheme.primaryGradient,
              borderRadius: BorderRadius.circular(20),
            ),
            child: Icon(Icons.mic_rounded, color: Colors.white, size: 40),
          ),
        ],
      ),
    );
  }
}

class _MainMicrophoneButton extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Center(
      child: GestureDetector(
        onTap: () => context.push('/voice-assistant'),
        child: Container(
          width: 160,
          height: 160,
          decoration: BoxDecoration(
            gradient: AppTheme.primaryGradient,
            shape: BoxShape.circle,
            boxShadow: [
              BoxShadow(
                color: AppTheme.primaryOrange.withOpacity(0.4),
                blurRadius: 30,
                offset: const Offset(0, 8),
                spreadRadius: 4,
              ),
              BoxShadow(
                color: AppTheme.primaryOrange.withOpacity(0.2),
                blurRadius: 60,
                offset: const Offset(0, 0),
                spreadRadius: 10,
              ),
            ],
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.mic_rounded, color: Colors.white, size: 56),
              const SizedBox(height: 8),
              Text(
                'बोलें',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.w600,
                ),
              ),
              Text(
                'Tap to Speak',
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: Colors.white.withOpacity(0.8),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _QuickActionsGrid extends StatelessWidget {
  final List<QuickAction> actions = [
    QuickAction(
      title: 'सड़क की समस्या',
      titleEn: 'Road Issue',
      icon: Icons.directions_rounded,
      color: AppConstants.complaintCategories[0].color,
      categoryId: 'road_damage',
    ),
    QuickAction(
      title: 'स्ट्रीटलाइट',
      titleEn: 'Streetlight',
      icon: Icons.lightbulb_rounded,
      color: AppConstants.complaintCategories[1].color,
      categoryId: 'streetlight',
    ),
    QuickAction(
      title: 'पानी की समस्या',
      titleEn: 'Water Issue',
      icon: Icons.water_drop_rounded,
      color: AppConstants.complaintCategories[2].color,
      categoryId: 'water_supply',
    ),
    QuickAction(
      title: 'कचरा संग्रह',
      titleEn: 'Garbage',
      icon: Icons.delete_rounded,
      color: AppConstants.complaintCategories[3].color,
      categoryId: 'garbage',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
        childAspectRatio: 1.1,
      ),
      itemCount: actions.length,
      itemBuilder: (context, index) {
        final action = actions[index];
        return GestureDetector(
          onTap: () => context.push('/complaint-category', extra: {'categoryId': action.categoryId}),
          child: Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: AppTheme.surfaceWhite,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: action.color.withOpacity(0.3), width: 1.5),
              boxShadow: AppTheme.cardShadow,
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  width: 56,
                  height: 56,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [action.color.withOpacity(0.2), action.color.withOpacity(0.05)],
                    ),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Icon(action.icon, color: action.color, size: 28),
                ),
                const SizedBox(height: 12),
                Text(
                  action.title,
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: AppTheme.textPrimary,
                  ),
                  textAlign: TextAlign.center,
                ),
                Text(
                  action.titleEn,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: action.color,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class QuickAction {
  final String title;
  final String titleEn;
  final IconData icon;
  final Color color;
  final String categoryId;

  const QuickAction({
    required this.title,
    required this.titleEn,
    required this.icon,
    required this.color,
    required this.categoryId,
  });
}

class _RecentComplaintsList extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // Demo data
    final demoComplaints = [
      {
        'id': 'SS-2026-0001',
        'category': 'road_damage',
        'title': 'सड़क में बड़ा गड्ढा',
        'location': 'दानापुर, पटना',
        'status': 'in_progress',
        'date': '25 Nov 2026',
      },
      {
        'id': 'SS-2026-0002',
        'category': 'streetlight',
        'title': 'स्ट्रीटलाइट नहीं जल रही',
        'location': 'गांधी मैदान के पास',
        'status': 'resolved',
        'date': '20 Nov 2026',
      },
    ];

    if (demoComplaints.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(32),
        decoration: BoxDecoration(
          color: AppTheme.surfaceWhite,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppTheme.dividerColor),
        ),
        child: Column(
          children: [
            Icon(Icons.assignment_outlined, size: 48, color: AppTheme.textHint),
            const SizedBox(height: 16),
            Text(
              'अभी तक कोई शिकायत नहीं',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                color: AppTheme.textSecondary,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'माइक्रोफोन दबाकर अपनी पहली शिकायत दर्ज करें',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: AppTheme.textHint,
              ),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      );
    }

    return Column(
      children: demoComplaints.map((complaint) {
        final category = AppConstants.complaintCategories
            .firstWhere((c) => c.id == complaint['category']);
        final status = AppConstants.complaintStatuses
            .firstWhere((s) => s.id == complaint['status']);

        return Container(
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppTheme.surfaceWhite,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppTheme.dividerColor),
            boxShadow: AppTheme.cardShadow,
          ),
          child: Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [category.color.withOpacity(0.2), category.color.withOpacity(0.05)],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(Icons.report_rounded, color: category.color, size: 24),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      complaint['title']!,
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: AppTheme.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      complaint['location']!,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppTheme.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(
                            color: status.color.withOpacity(0.15),
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Text(
                            status.nameHi,
                            style: Theme.of(context).textTheme.labelSmall?.copyWith(
                              color: status.color,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          complaint['date']!,
                          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: AppTheme.textHint,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: () => context.push('/complaint-details/${complaint['id']}'),
                icon: Icon(Icons.chevron_right_rounded, color: AppTheme.textHint),
              ),
            ],
          ),
        );
      }).toList(),
    );
  }
}