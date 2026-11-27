import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:photo_view/photo_view.dart';
import 'package:cached_network_image/cached_network_image.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/logger.dart';

class ComplaintDetailsScreen extends ConsumerStatefulWidget {
  final String complaintId;

  const ComplaintDetailsScreen({super.key, required this.complaintId});

  @override
  ConsumerState<ComplaintDetailsScreen> createState() => _ComplaintDetailsScreenState();
}

class _ComplaintDetailsScreenState extends ConsumerState<ComplaintDetailsScreen> {
  Map<String, dynamic>? _complaint;
  bool _isLoading = true;
  String _currentLanguage = 'hi';

  @override
  void initState() {
    super.initState();
    _loadLanguage();
    _loadComplaint();
  }

  Future<void> _loadLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _currentLanguage = prefs.getString(AppConstants.keyPreferredLanguage) ?? 'hi';
    });
  }

  Future<void> _loadComplaint() async {
    setState(() => _isLoading = true);

    try {
      // Demo data based on complaintId
      final demoComplaints = {
        'SS-2026-0001': {
          'complaintId': 'SS-2026-0001',
          'categoryId': 'road_damage',
          'title': 'सड़क में बड़ा गड्ढा',
          'description': 'मुख्य सड़क पर बड़ा गड्ढा है जिससे दुर्घटना हो सकती है। बारिश में पानी भर जाता है और पता नहीं चलता। कई लोग गिर चुके हैं।',
          'location': 'दानापुर, पटना - मुख्य सड़क, बस स्टैंड के पास',
          'latitude': 25.6212,
          'longitude': 85.1234,
          'status': 'in_progress',
          'date': '25 Nov 2026',
          'updatedAt': '26 Nov 2026',
          'hasImage': true,
          'imageUrl': 'assets/images/demo_road_damage.jpg',
          'statusHistory': [
            {'status': 'submitted', 'date': '25 Nov 2026', 'time': '10:30 AM', 'remark': 'शिकायत दर्ज की गई'},
            {'status': 'under_review', 'date': '25 Nov 2026', 'time': '2:15 PM', 'remark': 'समीक्षा के लिए भेजा गया'},
            {'status': 'assigned', 'date': '26 Nov 2026', 'time': '9:00 AM', 'remark': 'सड़क विभाग को सौंपा गया'},
            {'status': 'in_progress', 'date': '26 Nov 2026', 'time': '11:30 AM', 'remark': 'कार्य शुरू हो गया है'},
          ],
        },
        'SS-2026-0002': {
          'complaintId': 'SS-2026-0002',
          'categoryId': 'streetlight',
          'title': 'स्ट्रीटलाइट नहीं जल रही',
          'description': 'पिछले 2 हफ्ते से स्ट्रीटलाइट बंद है। रात में अंधेरा रहता है, आने-जाने में दिक्कत होती है।',
          'location': 'गांधी मैदान के पास, पटना',
          'latitude': 25.6189,
          'longitude': 85.1345,
          'status': 'resolved',
          'date': '20 Nov 2026',
          'updatedAt': '22 Nov 2026',
          'hasImage': true,
          'imageUrl': 'assets/images/demo_streetlight.jpg',
          'statusHistory': [
            {'status': 'submitted', 'date': '20 Nov 2026', 'time': '8:00 PM', 'remark': 'शिकायत दर्ज की गई'},
            {'status': 'under_review', 'date': '21 Nov 2026', 'time': '10:00 AM', 'remark': 'समीक्षा के लिए भेजा गया'},
            {'status': 'assigned', 'date': '21 Nov 2026', 'time': '2:00 PM', 'remark': 'बिजली विभाग को सौंपा गया'},
            {'status': 'in_progress', 'date': '22 Nov 2026', 'time': '10:00 AM', 'remark': 'बल्ब बदला जा रहा है'},
            {'status': 'resolved', 'date': '22 Nov 2026', 'time': '4:30 PM', 'remark': 'स्ट्रीटलाइट ठीक हो गई, चालू है'},
          ],
        },
      };

      await Future.delayed(const Duration(milliseconds: 300));

      if (mounted) {
        _complaint = demoComplaints[widget.complaintId] ?? demoComplaints['SS-2026-0001']!;
        setState(() => _isLoading = false);
      }
    } catch (e) {
      Logger.error('Failed to load complaint', e);
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(
        body: Container(
          decoration: const BoxDecoration(gradient: AppTheme.backgroundGradient),
          child: Center(child: CircularProgressIndicator(color: AppTheme.primaryOrange)),
        ),
      );
    }

    final complaint = _complaint!;
    final category = AppConstants.complaintCategories
        .firstWhere((c) => c.id == complaint['categoryId']);
    final status = AppConstants.complaintStatuses
        .firstWhere((s) => s.id == complaint['status']);

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.backgroundGradient),
        child: SafeArea(
          child: CustomScrollView(
            physics: const BouncingScrollPhysics(),
            slivers: [
              // App Bar
              SliverAppBar(
                pinned: true,
                floating: true,
                snap: true,
                backgroundColor: AppTheme.surfaceWhite,
                elevation: 0,
                surfaceTintColor: Colors.transparent,
                leading: IconButton(
                  onPressed: () => context.pop(),
                  icon: Icon(Icons.arrow_back_rounded, color: AppTheme.textPrimary),
                ),
                title: Text(
                  'शिकायत विवरण',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: AppTheme.textPrimary,
                  ),
                ),
                actions: [
                  IconButton(
                    onPressed: () => context.push('/complaint-tracking/${widget.complaintId}'),
                    icon: Icon(Icons.track_changes_rounded, color: AppTheme.primaryOrange),
                  ),
                  const SizedBox(width: 8),
                ],
              ),

              // Content
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Status Badge & Category
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                            decoration: BoxDecoration(
                              color: status.color.withOpacity(0.15),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              status.getLocalizedName(_currentLanguage),
                              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                                color: status.color,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                            decoration: BoxDecoration(
                              color: category.color.withOpacity(0.15),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              category.getLocalizedName(_currentLanguage),
                              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                                color: category.color,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ],
                      ).animate().fadeIn().slideY(begin: -0.2),

                      const SizedBox(height: 16),

                      // Title
                      Text(
                        complaint['title'],
                        style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppTheme.textPrimary,
                        ),
                      ).animate().fadeIn(delay: 100.ms).slideX(begin: -0.2),

                      const SizedBox(height: 16),

                      // Complaint ID & Date
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: AppTheme.surfaceWhite,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: AppTheme.dividerColor),
                          boxShadow: AppTheme.cardShadow,
                        ),
                        child: Column(
                          children: [
                            _InfoRow(
                              icon: Icons.confirmation_number_rounded,
                              iconColor: AppTheme.primaryOrange,
                              label: 'शिकायत नंबर',
                              value: complaint['complaintId'],
                            ),
                            const Divider(height: 24),
                            _InfoRow(
                              icon: Icons.calendar_today_rounded,
                              iconColor: AppTheme.infoBlue,
                              label: 'दर्ज करने की तारीख',
                              value: complaint['date'],
                            ),
                            const Divider(height: 24),
                            _InfoRow(
                              icon: Icons.update_rounded,
                              iconColor: AppTheme.successGreen,
                              label: 'अंतिम अपडेट',
                              value: complaint['updatedAt'],
                            ),
                          ],
                        ),
                      ).animate().fadeIn(delay: 200.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Location
                      _SectionCard(
                        title: 'स्थान',
                        icon: Icons.location_on_rounded,
                        iconColor: AppTheme.infoBlue,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              complaint['location'],
                              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                                color: AppTheme.textPrimary,
                                height: 1.5,
                              ),
                            ),
                            if (complaint['latitude'] != null && complaint['longitude'] != null) ...[
                              const SizedBox(height: 12),
                              Container(
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: AppTheme.secondaryCream,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Row(
                                  children: [
                                    Icon(Icons.gps_fixed_rounded, size: 18, color: AppTheme.textSecondary),
                                    const SizedBox(width: 8),
                                    Text(
                                      'Lat: ${complaint['latitude'].toStringAsFixed(6)}, Lng: ${complaint['longitude'].toStringAsFixed(6)}',
                                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                        color: AppTheme.textSecondary,
                                        fontFamily: 'monospace',
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ],
                        ),
                      ).animate().fadeIn(delay: 300.ms).slideX(begin: 0.2),

                      const SizedBox(height: 16),

                      // Description
                      _SectionCard(
                        title: 'विवरण',
                        icon: Icons.description_rounded,
                        iconColor: AppTheme.successGreen,
                        child: Text(
                          complaint['description'],
                          style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                            color: AppTheme.textPrimary,
                            height: 1.6,
                          ),
                        ),
                      ).animate().fadeIn(delay: 400.ms).slideX(begin: -0.2),

                      const SizedBox(height: 16),

                      // Photo
                      if (complaint['hasImage'] == true)
                        _SectionCard(
                          title: 'फोटो',
                          icon: Icons.photo_rounded,
                          iconColor: AppTheme.warningOrange,
                          child: GestureDetector(
                            onTap: () => _showFullScreenImage(complaint['imageUrl']),
                            child: Container(
                              width: double.infinity,
                              height: 220,
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: AppTheme.dividerColor),
                              ),
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(12),
                                child: Image.asset(
                                  complaint['imageUrl'],
                                  fit: BoxFit.cover,
                                  errorBuilder: (context, error, stackTrace) => Container(
                                    color: AppTheme.secondaryCream,
                                    child: Center(
                                      child: Column(
                                        mainAxisAlignment: MainAxisAlignment.center,
                                        children: [
                                          Icon(Icons.image_not_supported_rounded, size: 48, color: AppTheme.textHint),
                                          const SizedBox(height: 8),
                                          Text('फोटो उपलब्ध नहीं', style: TextStyle(color: AppTheme.textHint)),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ).animate().fadeIn(delay: 500.ms).slideY(begin: 0.2),

                      const SizedBox(height: 16),

                      // Status History
                      _SectionCard(
                        title: 'स्टेटस हिस्ट्री',
                        icon: Icons.history_rounded,
                        iconColor: AppTheme.primaryOrange,
                        child: Column(
                          children: (complaint['statusHistory'] as List).asMap().entries.map((entry) {
                            final index = entry.key;
                            final history = entry.value;
                            final historyStatus = AppConstants.complaintStatuses
                                .firstWhere((s) => s.id == history['status']);
                            final isLast = index == (complaint['statusHistory'] as List).length - 1;

                            return _StatusTimelineItem(
                              status: historyStatus,
                              date: history['date'],
                              time: history['time'],
                              remark: history['remark'],
                              isLast: isLast,
                              isCurrent: history['status'] == complaint['status'],
                            );
                          }).toList(),
                        ),
                      ).animate().fadeIn(delay: 600.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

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
                                'यह एक डेमो शिकायत है। वास्तविक सरकारी विभाग को नहीं भेजी गई।',
                                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                  color: AppTheme.warningOrange,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ).animate().fadeIn(delay: 700.ms),

                      const SizedBox(height: 100),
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

  void _showFullScreenImage(String imageUrl) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => Scaffold(
          backgroundColor: Colors.black,
          appBar: AppBar(
            backgroundColor: Colors.black,
            iconTheme: IconThemeData(color: Colors.white),
          ),
          body: PhotoView(
            imageProvider: AssetImage(imageUrl),
            minScale: PhotoViewComputedScale.contained,
            maxScale: PhotoViewComputedScale.covered * 3,
            backgroundDecoration: BoxDecoration(color: Colors.black),
          ),
        ),
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  final IconData icon;
  final Color iconColor;
  final String label;
  final String value;

  const _InfoRow({
    required this.icon,
    required this.iconColor,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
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
                  fontFamily: label == 'शिकायत नंबर' ? 'monospace' : null,
                  fontWeight: label == 'शिकायत नंबर' ? FontWeight.w600 : FontWeight.w400,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _SectionCard extends StatelessWidget {
  final String title;
  final IconData icon;
  final Color iconColor;
  final Widget child;

  const _SectionCard({
    required this.title,
    required this.icon,
    required this.iconColor,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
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
              Text(
                title,
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: AppTheme.textPrimary,
                ),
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

class _StatusTimelineItem extends StatelessWidget {
  final ComplaintStatus status;
  final String date;
  final String time;
  final String remark;
  final bool isLast;
  final bool isCurrent;

  const _StatusTimelineItem({
    required this.status,
    required this.date,
    required this.time,
    required this.remark,
    required this.isLast,
    required this.isCurrent,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Timeline
        Column(
          children: [
            Container(
              width: 24,
              height: 24,
              decoration: BoxDecoration(
                color: isCurrent ? status.color : AppTheme.dividerColor,
                shape: BoxShape.circle,
                border: isCurrent ? Border.all(color: status.color, width: 3) : null,
              ),
              child: isCurrent
                  ? Icon(Icons.check_rounded, color: Colors.white, size: 14)
                  : null,
            ),
            if (!isLast)
              Expanded(
                child: Container(
                  width: 2,
                  color: AppTheme.dividerColor,
                  margin: const EdgeInsets.only(top: 4, bottom: 4),
                ),
              ),
          ],
        ),
        const SizedBox(width: 16),

        // Content
        Expanded(
          child: Padding(
            padding: const EdgeInsets.only(bottom: 20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(
                        color: status.color.withOpacity(0.15),
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: Text(
                        status.getLocalizedName('hi'),
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: status.color,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    if (isCurrent) ...[
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppTheme.primaryOrange,
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          'वर्तमान',
                          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: Colors.white,
                            fontWeight: FontWeight.w600,
                            fontSize: 10,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  remark,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: AppTheme.textPrimary,
                    fontWeight: isCurrent ? FontWeight.w600 : FontWeight.w400,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '$date, $time',
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: AppTheme.textHint,
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}