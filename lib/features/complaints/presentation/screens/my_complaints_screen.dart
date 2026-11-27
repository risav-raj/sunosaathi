import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart'
import 'package:go_router/go_router.dart'
import 'package:flutter_animate/flutter_animate.dart'
import 'package:shared_preferences/shared_preferences.dart'

import '../../../../core/constants/app_constants.dart'
import '../../../../core/theme/app_theme.dart'
import '../../../../core/utils/logger.dart'
import 'complaint_details_screen.dart'
import 'complaint_tracking_screen.dart'

class MyComplaintsScreen extends ConsumerStatefulWidget {
  const MyComplaintsScreen({super.key});

  @override
  ConsumerState<MyComplaintsScreen> createState() => _MyComplaintsScreenState();
}

class _MyComplaintsScreenState extends ConsumerState<MyComplaintsScreen> {
  List<Map<String, dynamic>> _complaints = [];
  bool _isLoading = true;
  String _currentLanguage = 'hi';

  @override
  void initState() {
    super.initState();
    _loadLanguage();
    _loadComplaints();
  }

  Future<void> _loadLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _currentLanguage = prefs.getString(AppConstants.keyPreferredLanguage) ?? 'hi';
    });
  }

  Future<void> _loadComplaints() async {
    setState(() => _isLoading = true);

    try {
      // Demo data - in real app, fetch from Firestore
      final demoComplaints = [
        {
          'complaintId': 'SS-2026-0001',
          'categoryId': 'road_damage',
          'title': 'सड़क में बड़ा गड्ढा',
          'location': 'दानापुर, पटना',
          'status': 'in_progress',
          'date': '25 Nov 2026',
          'description': 'मुख्य सड़क पर बड़ा गड्ढा है जिससे दुर्घटना हो सकती है',
          'hasImage': true,
        },
        {
          'complaintId': 'SS-2026-0002',
          'categoryId': 'streetlight',
          'title': 'स्ट्रीटलाइट नहीं जल रही',
          'location': 'गांधी मैदान के पास',
          'status': 'resolved',
          'date': '20 Nov 2026',
          'description': 'पिछले 2 हफ्ते से स्ट्रीटलाइट बंद है',
          'hasImage': true,
        },
        {
          'complaintId': 'SS-2026-0003',
          'categoryId': 'water_supply',
          'title': 'पानी का रिसाव',
          'location': 'बोरिंग रोड, पटना',
          'status': 'assigned',
          'date': '15 Nov 2026',
          'description': 'पाइप लाइन से पानी बह रहा है',
          'hasImage': false,
        },
        {
          'complaintId': 'SS-2026-0004',
          'categoryId': 'garbage',
          'title': 'कचरा डिब्बा भरा हुआ',
          'location': 'कंकड़बाग, पटना',
          'status': 'under_review',
          'date': '10 Nov 2026',
          'description': 'कचरा डिब्बा ओवरफ्लो हो रहा है',
          'hasImage': true,
        },
      ];

      // Also load from local storage
      final prefs = await SharedPreferences.getInstance();
      final pendingComplaints = prefs.getStringList(AppConstants.keyPendingComplaints) ?? [];

      for (final complaintStr in pendingComplaints) {
        // Parse stored complaint data (simplified)
        demoComplaints.add({
          'complaintId': 'SS-2026-LOCAL',
          'categoryId': 'road_damage',
          'title': 'Local Complaint',
          'location': 'Local Area',
          'status': 'submitted',
          'date': DateTime.now().toString().substring(0, 10),
          'description': 'Locally stored complaint',
          'hasImage': false,
        });
      }

      if (mounted) {
        setState(() {
          _complaints = demoComplaints;
          _isLoading = false;
        });
      }
    } catch (e) {
      Logger.error('Failed to load complaints', e);
      if (mounted) {
        setState(() => _isLoading = false);
      }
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
              // Header
              Padding(
                padding: const EdgeInsets.all(20),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'मेरी शिकायतें',
                            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: AppTheme.textPrimary,
                            ),
                          ),
                          Text(
                            'My Complaints',
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: AppTheme.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      onPressed: _loadComplaints,
                      icon: Icon(Icons.refresh_rounded, color: AppTheme.primaryOrange, size: 24),
                    ),
                  ],
                ),
              ).animate().fadeIn().slideY(begin: -0.2),

              // Filter Chips
              _FilterChips(onFilterChanged: (filter) {}).animate().fadeIn(delay: 100.ms).slideX(begin: -0.2),

              // Complaints List
              Expanded(
                child: _isLoading
                    ? Center(
                        child: CircularProgressIndicator(color: AppTheme.primaryOrange),
                      )
                    : _complaints.isEmpty
                        ? _EmptyState().animate().fadeIn(delay: 200.ms)
                        : RefreshIndicator(
                            onRefresh: _loadComplaints,
                            color: AppTheme.primaryOrange,
                            child: ListView.builder(
                              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                              physics: const BouncingScrollPhysics(),
                              itemCount: _complaints.length,
                              itemBuilder: (context, index) {
                                final complaint = _complaints[index];
                                return _ComplaintCard(
                                  complaint: complaint,
                                  languageCode: _currentLanguage,
                                  onTap: () {
                                    context.push('/complaint-details/${complaint['complaintId']}');
                                  },
                                  onTrack: () {
                                    context.push('/complaint-tracking/${complaint['complaintId']}');
                                  },
                                ).animate().fadeIn(delay: (200 + index * 60).ms).slideX(begin: 0.2);
                              },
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

class _FilterChips extends StatelessWidget {
  final ValueChanged<String> onFilterChanged;

  const _FilterChips({required this.onFilterChanged});

  @override
  Widget build(BuildContext context) {
    final filters = ['सभी', 'सबमिट', 'समीक्षा', 'नियुक्त', 'प्रगति', 'हल', 'अस्वीकृत'];

    return SizedBox(
      height: 48,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: filters.length,
        separatorBuilder: (context, index) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final filter = filters[index];
          final isSelected = index == 0;
          return FilterChip(
            label: Text(filter),
            selected: isSelected,
            onSelected: (selected) => onFilterChanged(filter),
            backgroundColor: AppTheme.surfaceWhite,
            selectedColor: AppTheme.primaryOrange.withOpacity(0.2),
            checkmarkColor: AppTheme.primaryOrange,
            labelStyle: Theme.of(context).textTheme.labelMedium?.copyWith(
              color: isSelected ? AppTheme.primaryOrange : AppTheme.textSecondary,
              fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
            ),
            side: BorderSide(
              color: isSelected ? AppTheme.primaryOrange : AppTheme.dividerColor,
            ),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(20),
            ),
          );
        },
      ),
    );
  }
}

class _ComplaintCard extends StatelessWidget {
  final Map<String, dynamic> complaint;
  final String languageCode;
  final VoidCallback onTap;
  final VoidCallback onTrack;

  const _ComplaintCard({
    required this.complaint,
    required this.languageCode,
    required this.onTap,
    required this.onTrack,
  });

  @override
  Widget build(BuildContext context) {
    final category = AppConstants.complaintCategories
        .firstWhere((c) => c.id == complaint['categoryId']);
    final status = AppConstants.complaintStatuses
        .firstWhere((s) => s.id == complaint['status']);

    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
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
            // Header
            Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [category.color.withOpacity(0.2), category.color.withOpacity(0.05)],
                    ),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(
                    _getCategoryIcon(complaint['categoryId']),
                    color: category.color,
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        complaint['title'],
                        style: Theme.of(context).textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppTheme.textPrimary,
                        ),
                      ),
                      Text(
                        complaint['complaintId'],
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: AppTheme.textHint,
                          fontFamily: 'monospace',
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: status.color.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    status.getLocalizedName(languageCode),
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: status.color,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 12),

            // Location & Date
            Row(
              children: [
                Icon(Icons.location_on_rounded, size: 14, color: AppTheme.textHint),
                const SizedBox(width: 4),
                Expanded(
                  child: Text(
                    complaint['location'],
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: AppTheme.textSecondary,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                const SizedBox(width: 12),
                Icon(Icons.calendar_today_rounded, size: 14, color: AppTheme.textHint),
                const SizedBox(width: 4),
                Text(
                  complaint['date'],
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppTheme.textHint,
                  ),
                ),
              ],
            ),

            const SizedBox(height: 12),

            // Description
            Text(
              complaint['description'],
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                color: AppTheme.textSecondary,
                height: 1.4,
              ),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),

            const SizedBox(height: 12),

            // Action Buttons
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: onTrack,
                    icon: Icon(Icons.track_changes_rounded, size: 16),
                    label: Text('ट्रैक करें'),
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: onTap,
                    icon: Icon(Icons.visibility_rounded, size: 16),
                    label: Text('विवरण'),
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                    ),
                  ),
                ),
              ],
            ),
          ],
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

class _EmptyState extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 120,
              height: 120,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [AppTheme.primaryOrange.withOpacity(0.15), AppTheme.primaryOrange.withOpacity(0.05)],
                ),
                shape: BoxShape.circle,
              ),
              child: Icon(Icons.assignment_outlined, size: 60, color: AppTheme.primaryOrange),
            ),
            const SizedBox(height: 24),
            Text(
              'अभी तक कोई शिकायत नहीं',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w700,
                color: AppTheme.textPrimary,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 12),
            Text(
              'माइक्रोफोन दबाकर अपनी पहली शिकायत दर्ज करें।\nयह आसान और तेज़ है।',
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                color: AppTheme.textSecondary,
                height: 1.6,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 32),
            ElevatedButton.icon(
              onPressed: () => context.push('/voice-assistant'),
              icon: Icon(Icons.mic_rounded),
              label: Text('शिकायत दर्ज करें'),
              style: ElevatedButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 16),
              ),
            ),
          ],
        ),
      ),
    );
  }
}