import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:fl_chart/fl_chart.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/logger.dart';
import 'complaint_management_screen.dart';
import 'analytics_dashboard_screen.dart';

class AdminDashboardScreen extends ConsumerStatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  ConsumerState<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends ConsumerState<AdminDashboardScreen> {
  int _selectedIndex = 0;
  bool _isLoading = false;

  // Demo data
  final Map<String, dynamic> _stats = {
    'total': 156,
    'today': 12,
    'pending': 23,
    'resolved': 110,
    'inProgress': 23,
  };

  final List<Map<String, dynamic>> _categoryStats = [
    {'category': 'road_damage', 'count': 58, 'percentage': 37.2},
    {'category': 'streetlight', 'count': 34, 'percentage': 21.8},
    {'category': 'water_supply', 'count': 42, 'percentage': 26.9},
    {'category': 'garbage', 'count': 22, 'percentage': 14.1},
  ];

  final List<Map<String, dynamic>> _recentComplaints = [
    {'id': 'SS-2026-0001', 'category': 'road_damage', 'location': 'दानापुर, पटना', 'status': 'in_progress', 'time': '2 घंटे पहले'},
    {'id': 'SS-2026-0002', 'category': 'streetlight', 'location': 'गांधी मैदान', 'status': 'resolved', 'time': '4 घंटे पहले'},
    {'id': 'SS-2026-0003', 'category': 'water_supply', 'location': 'बोरिंग रोड', 'status': 'assigned', 'time': '6 घंटे पहले'},
    {'id': 'SS-2026-0004', 'category': 'garbage', 'location': 'कंकड़बाग', 'status': 'under_review', 'time': '8 घंटे पहले'},
    {'id': 'SS-2026-0005', 'category': 'road_damage', 'location': 'राजेंद्र नगर', 'status': 'submitted', 'time': '10 घंटे पहले'},
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.backgroundGradient),
        child: SafeArea(
          child: Row(
            children: [
              // Side Navigation
              _buildSideNav(),

              // Main Content
              Expanded(
                child: SingleChildScrollView(
                  physics: const BouncingScrollPhysics(),
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Header
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'डैशबोर्ड',
                                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                                  fontWeight: FontWeight.w700,
                                  color: AppTheme.textPrimary,
                                ),
                              ),
                              Text(
                                'Suno Saathi Admin Panel',
                                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                  color: AppTheme.textSecondary,
                                ),
                              ),
                            ],
                          ),
                          Row(
                            children: [
                              _buildStatChip('कुल', _stats['total'].toString(), AppTheme.primaryOrange),
                              const SizedBox(width: 12),
                              _buildStatChip('आज', _stats['today'].toString(), AppTheme.infoBlue),
                              const SizedBox(width: 12),
                              _buildStatChip('लंबित', _stats['pending'].toString(), AppTheme.warningOrange),
                              const SizedBox(width: 12),
                              IconButton(
                                onPressed: () => setState(() {}),
                                icon: Icon(Icons.refresh_rounded, color: AppTheme.primaryOrange),
                                tooltip: 'रीफ्रेश',
                              ),
                            ],
                          ),
                        ],
                      ).animate().fadeIn().slideY(begin: -0.2),

                      const SizedBox(height: 24),

                      // Stats Cards
                      _buildStatsGrid().animate().fadeIn(delay: 100.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Charts Row
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            flex: 2,
                            child: _buildCategoryChart().animate().fadeIn(delay: 200.ms).slideX(begin: -0.2),
                          ),
                          const SizedBox(width: 24),
                          Expanded(
                            child: _buildStatusChart().animate().fadeIn(delay: 300.ms).slideX(begin: 0.2),
                          ),
                        ],
                      ),

                      const SizedBox(height: 24),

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
                            onPressed: () => context.push('/admin/complaints'),
                            child: Text('सभी देखें', style: TextStyle(color: AppTheme.primaryOrange)),
                          ),
                        ],
                      ).animate().fadeIn(delay: 400.ms).slideX(begin: -0.2),

                      const SizedBox(height: 16),

                      _buildRecentComplaintsTable().animate().fadeIn(delay: 500.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Quick Actions
                      _buildQuickActions().animate().fadeIn(delay: 600.ms).slideY(begin: 0.2),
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

  Widget _buildSideNav() {
    final navItems = [
      {'icon': Icons.dashboard_rounded, 'label': 'डैशबोर्ड', 'route': '/admin/dashboard'},
      {'icon': Icons.assignment_rounded, 'label': 'शिकायत प्रबंधन', 'route': '/admin/complaints'},
      {'icon': Icons.analytics_rounded, 'label': 'एनालिटिक्स', 'route': '/admin/analytics'},
      {'icon': Icons.people_rounded, 'label': 'उपयोगकर्ता', 'route': '/admin/users'},
      {'icon': Icons.settings_rounded, 'label': 'सेटिंग्स', 'route': '/admin/settings'},
    ];

    return Container(
      width: 260,
      height: double.infinity,
      decoration: BoxDecoration(
        color: AppTheme.surfaceWhite,
        border: Border(right: BorderSide(color: AppTheme.dividerColor)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 20,
            offset: const Offset(4, 0),
          ),
        ],
      ),
      child: Column(
        children: [
          // Logo
          Container(
            height: 80,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: AppTheme.dividerColor)),
            ),
            child: Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    gradient: AppTheme.primaryGradient,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(Icons.admin_panel_settings_rounded, color: Colors.white, size: 22),
                ),
                const SizedBox(width: 12),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text('Suno Saathi', style: TextStyle(fontWeight: FontWeight.w700, color: AppTheme.textPrimary, fontSize: 16)),
                    Text('Admin', style: TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                  ],
                ),
              ],
            ),
          ),

          // Nav Items
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.symmetric(vertical: 8),
              itemCount: navItems.length,
              itemBuilder: (context, index) {
                final item = navItems[index];
                final isSelected = _selectedIndex == index;
                return ListTile(
                  leading: Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      gradient: isSelected
                          ? AppTheme.primaryGradient
                          : LinearGradient(colors: [AppTheme.secondaryCream, AppTheme.secondaryCream]),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(
                      item['icon'] as IconData,
                      color: isSelected ? Colors.white : AppTheme.textSecondary,
                      size: 20,
                    ),
                  ),
                  title: Text(
                    item['label'] as String,
                    style: TextStyle(
                      fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
                      color: isSelected ? AppTheme.primaryOrange : AppTheme.textPrimary,
                    ),
                  ),
                  selected: isSelected,
                  selectedTileColor: AppTheme.primaryOrange.withOpacity(0.1),
                  onTap: () {
                    setState(() => _selectedIndex = index);
                    context.go(item['route'] as String);
                  },
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                );
              },
            ),
          ),

          // Bottom
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppTheme.warningOrange.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppTheme.warningOrange.withOpacity(0.3)),
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.warning_amber_rounded, color: AppTheme.warningOrange, size: 20),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'डेमो मोड: डेटा सिम्युलेटेड है',
                          style: TextStyle(color: AppTheme.warningOrange, fontSize: 12, fontWeight: FontWeight.w500),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                TextButton.icon(
                  onPressed: () => context.go('/home'),
                  icon: Icon(Icons.logout_rounded, size: 18, color: AppTheme.errorRed),
                  label: Text('लॉग आउट', style: TextStyle(color: AppTheme.errorRed)),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatChip(String label, String value, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withOpacity(0.3)),
      ),
      child: Column(
        children: [
          Text(value, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: color)),
          Text(label, style: TextStyle(fontSize: 11, color: color.withOpacity(0.8))),
        ],
      ),
    );
  }

  Widget _buildStatsGrid() {
    final stats = [
      {'title': 'कुल शिकायतें', 'value': _stats['total'].toString(), 'change': '+12%', 'icon': Icons.assignment_rounded, 'color': AppTheme.primaryOrange},
      {'title': 'हल हुईं', 'value': _stats['resolved'].toString(), 'change': '+8%', 'icon': Icons.check_circle_rounded, 'color': AppTheme.successGreen},
      {'title': 'प्रगति में', 'value': _stats['inProgress'].toString(), 'change': '-2%', 'icon': Icons.engineering_rounded, 'color': AppTheme.infoBlue},
      {'title': 'लंबित', 'value': _stats['pending'].toString(), 'change': '+5%', 'icon': Icons.pending_rounded, 'color': AppTheme.warningOrange},
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 4,
        crossAxisSpacing: 16,
        mainAxisSpacing: 16,
        childAspectRatio: 1.3,
      ),
      itemCount: stats.length,
      itemBuilder: (context, index) {
        final stat = stats[index];
        final color = stat['color'] as Color;
        return Container(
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
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(colors: [color.withOpacity(0.2), color.withOpacity(0.05)]),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(stat['icon'] as IconData, color: color, size: 20),
                  ),
                  const Spacer(),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(
                      color: color.withOpacity(0.15),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: Text(
                      stat['change'] as String,
                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: color),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              Text(
                stat['value'] as String,
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: AppTheme.textPrimary,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                stat['title'] as String,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(color: AppTheme.textSecondary),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildCategoryChart() {
    return Container(
      height: 350,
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
          Text('श्रेणी-वार वितरण', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 20),
          Expanded(
            child: PieChart(
              PieChartData(
                sections: _categoryStats.asMap().entries.map((entry) {
                  final index = entry.key;
                  final stat = entry.value;
                  final category = AppConstants.complaintCategories[index];
                  return PieChartSectionData(
                    value: stat['percentage'].toDouble(),
                    title: '${stat['percentage']}%',
                    color: category.color,
                    radius: 80,
                    titleStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Colors.white),
                    badgeWidget: _CategoryBadge(category: category, count: stat['count']),
                    badgePositionPercentageOffset: 1.3,
                  );
                }).toList(),
                centerSpaceRadius: 50,
                sectionsSpace: 2,
              ),
            ),
          ),
          const SizedBox(height: 16),
          Wrap(
            spacing: 16,
            runSpacing: 8,
            children: _categoryStats.asMap().entries.map((entry) {
              final index = entry.key;
              final stat = entry.value;
              final category = AppConstants.complaintCategories[index];
              return Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(width: 12, height: 12, decoration: BoxDecoration(color: category.color, shape: BoxShape.circle)),
                  const SizedBox(width: 8),
                  Text('${category.nameHi}: ${stat['count']} (${stat['percentage']}%)', style: TextStyle(fontSize: 12)),
                ],
              );
            }).toList(),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusChart() {
    final statusData = [
      {'status': 'submitted', 'count': 12},
      {'status': 'under_review', 'count': 18},
      {'status': 'assigned', 'count': 22},
      {'status': 'in_progress', 'count': 23},
      {'status': 'resolved', 'count': 110},
      {'status': 'rejected', 'count': 5},
    ];

    return Container(
      height: 350,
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
          Text('स्टेटस वितरण', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 20),
          Expanded(
            child: BarChart(
              BarChartData(
                alignment: BarChartAlignment.spaceAround,
                maxY: 120,
                barTouchData: BarTouchData(enabled: true),
                titlesData: FlTitlesData(
                  leftTitles: AxisTitles(
                    sideTitles: SideTitles(showTitles: true, reservedSize: 35, getTitlesWidget: (value, meta) => Text(value.toInt().toString(), style: TextStyle(fontSize: 10))),
                  ),
                  bottomTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      getTitlesWidget: (value, meta) {
                        if (value.toInt() >= statusData.length) return const Text('');
                        final status = AppConstants.complaintStatuses[value.toInt()];
                        return Padding(
                          padding: const EdgeInsets.only(top: 8),
                          child: Text(status.nameHi, style: TextStyle(fontSize: 10), textAlign: TextAlign.center),
                        );
                      },
                    ),
                  ),
                  rightTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  topTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                ),
                gridData: FlGridData(show: true, drawVerticalLine: false, horizontalInterval: 20, getDrawingHorizontalLine: (value) => FlLine(color: AppTheme.dividerColor, strokeWidth: 1)),
                borderData: FlBorderData(show: false),
                barGroups: statusData.asMap().entries.map((entry) {
                  final index = entry.key;
                  final data = entry.value;
                  final status = AppConstants.complaintStatuses[index];
                  return BarChartGroupData(
                    x: index,
                    barRods: [
                      BarChartRodData(
                        toY: data['count'].toDouble(),
                        color: status.color,
                        width: 20,
                        borderRadius: BorderRadius.circular(4),
                        backDrawRodData: BackgroundBarChartRodData(show: true, toY: 120, color: status.color.withOpacity(0.05)),
                      ),
                    ],
                  );
                }).toList(),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRecentComplaintsTable() {
    return Container(
      decoration: BoxDecoration(
        color: AppTheme.surfaceWhite,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.dividerColor),
        boxShadow: AppTheme.cardShadow,
      ),
      child: Column(
        children: [
          // Header
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AppTheme.secondaryCream,
              borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
              border: Border(bottom: BorderSide(color: AppTheme.dividerColor)),
            ),
            child: Row(
              children: [
                Expanded(flex: 2, child: Text('शिकायत ID', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textSecondary))),
                Expanded(flex: 2, child: Text('श्रेणी', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textSecondary))),
                Expanded(flex: 3, child: Text('स्थान', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textSecondary))),
                Expanded(flex: 2, child: Text('स्टेटस', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textSecondary))),
                Expanded(child: Text('समय', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textSecondary))),
                SizedBox(width: 60),
              ],
            ),
          ),
          // Rows
          ..._recentComplaints.asMap().entries.map((entry) {
            final index = entry.key;
            final complaint = entry.value;
            final category = AppConstants.complaintCategories.firstWhere((c) => c.id == complaint['category']);
            final status = AppConstants.complaintStatuses.firstWhere((s) => s.id == complaint['status']);
            return Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                border: Border(bottom: index == _recentComplaints.length - 1 ? BorderSide.none : BorderSide(color: AppTheme.dividerColor)),
              ),
              child: Row(
                children: [
                  Expanded(flex: 2, child: Text(complaint['id'], style: TextStyle(fontFamily: 'monospace', fontSize: 13, fontWeight: FontWeight.w600))),
                  Expanded(flex: 2, child: Row(children: [Container(width: 8, height: 8, decoration: BoxDecoration(color: category.color, shape: BoxShape.circle)), const SizedBox(width: 8), Text(category.nameHi, style: TextStyle(fontSize: 13))])),
                  Expanded(flex: 3, child: Text(complaint['location'], style: TextStyle(fontSize: 13, color: AppTheme.textSecondary), overflow: TextOverflow.ellipsis)),
                  Expanded(flex: 2, child: Container(padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4), decoration: BoxDecoration(color: status.color.withOpacity(0.15), borderRadius: BorderRadius.circular(4)), child: Text(status.nameHi, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: status.color), textAlign: TextAlign.center))),
                  Expanded(child: Text(complaint['time'], style: TextStyle(fontSize: 12, color: AppTheme.textHint))),
                  SizedBox(width: 60, child: IconButton(icon: Icon(Icons.visibility_rounded, size: 18, color: AppTheme.primaryOrange), onPressed: () {})),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }

  Widget _buildQuickActions() {
    final actions = [
      {'title': 'सभी शिकायतें देखें', 'icon': Icons.assignment_rounded, 'color': AppTheme.primaryOrange, 'route': '/admin/complaints'},
      {'title': 'विस्तृत एनालिटिक्स', 'icon': Icons.analytics_rounded, 'color': AppTheme.infoBlue, 'route': '/admin/analytics'},
      {'title': 'उपयोगकर्ता प्रबंधित करें', 'icon': Icons.people_rounded, 'color': AppTheme.successGreen, 'route': '/admin/users'},
      {'title': 'सिस्टम सेटिंग्स', 'icon': Icons.settings_rounded, 'color': AppTheme.warningOrange, 'route': '/admin/settings'},
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('त्वरित कार्य', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 16),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: actions.map((action) {
            return InkWell(
              onTap: () => context.go(action['route'] as String),
              child: Container(
                width: 200,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppTheme.surfaceWhite,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: (action['color'] as Color).withOpacity(0.3)),
                  boxShadow: AppTheme.cardShadow,
                ),
                child: Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        gradient: LinearGradient(colors: [(action['color'] as Color).withOpacity(0.2), (action['color'] as Color).withOpacity(0.05)]),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Icon(action['icon'] as IconData, color: action['color'] as Color, size: 22),
                    ),
                    const SizedBox(width: 12),
                    Expanded(child: Text(action['title'] as String, style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13))),
                  ],
                ),
              ),
            );
          }).toList(),
        ),
      ],
    );
  }
}

class _CategoryBadge extends StatelessWidget {
  final ComplaintCategory category;
  final int count;

  const _CategoryBadge({required this.category, required this.count});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: category.color,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text('$count', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: Colors.white)),
    );
  }
}