import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:fl_chart/fl_chart.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';

class AnalyticsDashboardScreen extends ConsumerStatefulWidget {
  const AnalyticsDashboardScreen({super.key});

  @override
  ConsumerState<AnalyticsDashboardScreen> createState() => _AnalyticsDashboardScreenState();
}

class _AnalyticsDashboardScreenState extends RefState<AnalyticsDashboardScreen> {
  String _timeRange = 'week';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.backgroundGradient),
        child: SafeArea(
          child: Row(
            children: [
              _buildSideNav(2),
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
                              Text('एनालिटिक्स', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
                              Text('शिकायत प्रवृत्तियों और प्रदर्शन मेट्रिक्स', style: TextStyle(color: AppTheme.textSecondary)),
                            ],
                          ),
                          SegmentedButton<String>(
                            segments: [
                              ButtonSegment(value: 'day', label: Text('दिन'), icon: Icon(Icons.today_rounded, size: 18)),
                              ButtonSegment(value: 'week', label: Text('सप्ताह'), icon: Icon(Icons.date_range_rounded, size: 18)),
                              ButtonSegment(value: 'month', label: Text('महीना'), icon: Icon(Icons.calendar_month_rounded, size: 18)),
                            ],
                            selected: {_timeRange},
                            onSelectionChanged: (s) => setState(() => _timeRange = s.first),
                            style: ButtonStyle(backgroundColor: WidgetStateProperty.resolveWith((states) => states.contains(WidgetState.selected) ? AppTheme.primaryOrange : Colors.transparent), foregroundColor: WidgetStateProperty.resolveWith((states) => states.contains(WidgetState.selected) ? Colors.white : AppTheme.textPrimary)),
                          ),
                        ],
                      ).animate().fadeIn().slideY(begin: -0.2),

                      const SizedBox(height: 24),

                      // KPI Cards
                      _buildKPICards().animate().fadeIn(delay: 100.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Charts
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(flex: 2, child: _buildTrendChart().animate().fadeIn(delay: 200.ms).slideX(begin: -0.2)),
                          const SizedBox(width: 24),
                          Expanded(child: _buildCategoryBreakdown().animate().fadeIn(delay: 300.ms).slideX(begin: 0.2)),
                        ],
                      ),

                      const SizedBox(height: 24),

                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(flex: 2, child: _buildResolutionTimeChart().animate().fadeIn(delay: 400.ms).slideY(begin: 0.2)),
                          const SizedBox(width: 24),
                          Expanded(child: _buildUserEngagementChart().animate().fadeIn(delay: 500.ms).slideY(begin: 0.2)),
                        ],
                      ),

                      const SizedBox(height: 24),

                      // Heatmap
                      _buildLocationHeatmap().animate().fadeIn(delay: 600.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Language Distribution
                      _buildLanguageDistribution().animate().fadeIn(delay: 700.ms).slideY(begin: 0.2),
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

  Widget _buildSideNav(int selectedIndex) {
    final navItems = [
      {'icon': Icons.dashboard_rounded, 'label': 'डैशबोर्ड', 'route': '/admin/dashboard'},
      {'icon': Icons.assignment_rounded, 'label': 'शिकायत प्रबंधन', 'route': '/admin/complaints'},
      {'icon': Icons.analytics_rounded, 'label': 'एनालिटिक्स', 'route': '/admin/analytics'},
      {'icon': Icons.people_rounded, 'label': 'उपयोगकर्ता', 'route': '/admin/users'},
      {'icon': Icons.settings_rounded, 'label': 'सेटिंग्स', 'route': '/admin/settings'},
    ];

    return Container(width: 260, height: double.infinity, decoration: BoxDecoration(color: AppTheme.surfaceWhite, border: Border(right: BorderSide(color: AppTheme.dividerColor)), boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 20, offset: Offset(4, 0))]), child: Column(children: [
      Container(height: 80, padding: EdgeInsets.all(16), decoration: BoxDecoration(border: Border(bottom: BorderSide(color: AppTheme.dividerColor))), child: Row(children: [Container(width: 40, height: 40, decoration: BoxDecoration(gradient: AppTheme.primaryGradient, borderRadius: BorderRadius.circular(10)), child: Icon(Icons.admin_panel_settings_rounded, color: Colors.white, size: 22)), SizedBox(width: 12), Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [Text('Suno Saathi', style: TextStyle(fontWeight: FontWeight.w700, color: AppTheme.textPrimary, fontSize: 16)), Text('Admin', style: TextStyle(color: AppTheme.textSecondary, fontSize: 12))])])),
      Expanded(child: ListView.builder(padding: EdgeInsets.symmetric(vertical: 8), itemCount: navItems.length, itemBuilder: (context, index) {
        final item = navItems[index];
        final isSelected = selectedIndex == index;
        return ListTile(leading: Container(width: 36, height: 36, decoration: BoxDecoration(gradient: isSelected ? AppTheme.primaryGradient : LinearGradient(colors: [AppTheme.secondaryCream, AppTheme.secondaryCream]), borderRadius: BorderRadius.circular(10)), child: Icon(item['icon'] as IconData, color: isSelected ? Colors.white : AppTheme.textSecondary, size: 20)), title: Text(item['label'] as String, style: TextStyle(fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500, color: isSelected ? AppTheme.primaryOrange : AppTheme.textPrimary)), selected: isSelected, selectedTileColor: AppTheme.primaryOrange.withOpacity(0.1), onTap: () => context.go(item['route'] as String), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)), contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 4));
      })),
      Padding(padding: EdgeInsets.all(16), child: Column(children: [Container(padding: EdgeInsets.all(12), decoration: BoxDecoration(color: AppTheme.warningOrange.withOpacity(0.1), borderRadius: BorderRadius.circular(12), border: Border.all(color: AppTheme.warningOrange.withOpacity(0.3))), child: Row(children: [Icon(Icons.warning_amber_rounded, color: AppTheme.warningOrange, size: 20), SizedBox(width: 8), Expanded(child: Text('डेमो मोड: डेटा सिम्युलेटेड है', style: TextStyle(color: AppTheme.warningOrange, fontSize: 12, fontWeight: FontWeight.w500)))]), SizedBox(height: 12), TextButton.icon(onPressed: () => context.go('/home'), icon: Icon(Icons.logout_rounded, size: 18, color: AppTheme.errorRed), label: Text('लॉग आउट', style: TextStyle(color: AppTheme.errorRed)))])),
    ]));
  }

  Widget _buildKPICards() {
    final kpis = [
      {'title': 'कुल शिकायतें', 'value': '1,234', 'change': '+12.5%', 'trend': 'up', 'icon': Icons.assignment_rounded, 'color': AppTheme.primaryOrange},
      {'title': 'हल दर', 'value': '87.3%', 'change': '+2.1%', 'trend': 'up', 'icon': Icons.check_circle_rounded, 'color': AppTheme.successGreen},
      {'title': 'औसत समाधान समय', 'value': '2.4 दिन', 'change': '-0.3 दिन', 'trend': 'up', 'icon': Icons.timer_rounded, 'color': AppTheme.infoBlue},
      {'title': 'सक्रिय उपयोगकर्ता', 'value': '567', 'change': '+8.2%', 'trend': 'up', 'icon': Icons.people_rounded, 'color': AppTheme.warningOrange},
      {'title': 'आवाज़ उपयोग', 'value': '91%', 'change': '+3%', 'trend': 'up', 'icon': Icons.mic_rounded, 'color': AppTheme.primaryOrangeLight},
      {'title': 'संतुष्टि स्कोर', 'value': '4.2/5', 'change': '+0.1', 'trend': 'up', 'icon': Icons.star_rounded, 'color': AppTheme.successGreen},
    ];

    return GridView.builder(shrinkWrap: true, physics: NeverScrollableScrollPhysics(), gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 3, crossAxisSpacing: 16, mainAxisSpacing: 16, childAspectRatio: 1.4), itemCount: kpis.length, itemBuilder: (context, index) {
      final kpi = kpis[index];
      final color = kpi['color'] as Color;
      final trendUp = kpi['trend'] == 'up';
      return Container(padding: EdgeInsets.all(20), decoration: BoxDecoration(color: AppTheme.surfaceWhite, borderRadius: BorderRadius.circular(16), border: Border.all(color: AppTheme.dividerColor), boxShadow: AppTheme.cardShadow), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [Container(width: 40, height: 40, decoration: BoxDecoration(gradient: LinearGradient(colors: [color.withOpacity(0.2), color.withOpacity(0.05)]), borderRadius: BorderRadius.circular(10)), child: Icon(kpi['icon'] as IconData, color: color, size: 20)), Spacer(), Icon(trendUp ? Icons.trending_up_rounded : Icons.trending_down_rounded, color: trendUp ? AppTheme.successGreen : AppTheme.errorRed, size: 18)]),
        SizedBox(height: 16),
        Text(kpi['value'] as String, style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        SizedBox(height: 4),
        Text(kpi['title'] as String, style: TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
        SizedBox(height: 8),
        Row(children: [Text(kpi['change'] as String, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: trendUp ? AppTheme.successGreen : AppTheme.errorRed)), Text(' vs पिछला ${_timeRange}', style: TextStyle(fontSize: 11, color: AppTheme.textHint))]),
      ]));
    });
  }

  Widget _buildTrendChart() {
    final spots = [FlSpot(0, 45), FlSpot(1, 52), FlSpot(2, 48), FlSpot(3, 61), FlSpot(4, 55), FlSpot(5, 67), FlSpot(6, 72)];
    return _ChartCard(title: 'दैनिक शिकायत प्रवृत्ति', subtitle: 'पिछले 7 दिन', child: SizedBox(height: 280, child: LineChart(LineChartData(gridData: FlGridData(show: true, drawVerticalLine: false, horizontalInterval: 10, getDrawingHorizontalLine: (v) => FlLine(color: AppTheme.dividerColor)), titlesData: FlTitlesData(leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, reservedSize: 40, getTitlesWidget: (v, m) => Text(v.toInt().toString(), style: TextStyle(fontSize: 10)))), bottomTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, getTitlesWidget: (v, m) => ['सो', 'मंग', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'][v.toInt() % 7] as String, style: TextStyle(fontSize: 10))), rightTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)), topTitles: AxisTitles(sideTitles: SideTitles(showTitles: false))), borderData: FlBorderData(show: false), lineBarsData: [LineChartBarData(spots: spots, isCurved: true, color: AppTheme.primaryOrange, barWidth: 3, dotData: FlDotData(show: true, getDotPainter: (s, p, d, i) => FlDotCirclePainter(radius: 4, color: AppTheme.primaryOrange)), belowBarData: BarAreaData(show: true, color: AppTheme.primaryOrange.withOpacity(0.1)))], minY: 0, maxY: 100))));
  }

  Widget _buildCategoryBreakdown() {
    final data = [('सड़क', 37.2, AppConstants.complaintCategories[0].color), ('स्ट्रीटलाइट', 21.8, AppConstants.complaintCategories[1].color), ('पानी', 26.9, AppConstants.complaintCategories[2].color), ('कचरा', 14.1, AppConstants.complaintCategories[3].color)];
    return _ChartCard(title: 'श्रेणी वितरण', subtitle: 'प्रतिशत विभाजन', child: SizedBox(height: 280, child: PieChart(PieChartData(sections: data.asMap().entries.map((e) { final i = e.key; final (name, pct, color) = e.value; return PieChartSectionData(value: pct, title: '${pct}%', color: color, radius: 70, titleStyle: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.white)); }).toList(), centerSpaceRadius: 40, sectionsSpace: 2))));
  }

  Widget _buildResolutionTimeChart() {
    final data = [('0-1 दिन', 35), ('1-3 दिन', 42), ('3-7 दिन', 18), ('7+ दिन', 5)];
    return _ChartCard(title: 'समाधान समय', subtitle: 'शिकायतों का वितरण', child: SizedBox(height: 280, child: BarChart(BarChartData(alignment: BarChartAlignment.spaceAround, maxY: 50, titlesData: FlTitlesData(leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, reservedSize: 35, getTitlesWidget: (v, m) => Text(v.toInt().toString(), style: TextStyle(fontSize: 10)))), bottomTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, getTitlesWidget: (v, m) { if (v.toInt() >= data.length) return Text(''); return Text(data[v.toInt()].$1, style: TextStyle(fontSize: 10)); }))), gridData: FlGridData(show: true, drawVerticalLine: false), borderData: FlBorderData(show: false), barGroups: data.asMap().entries.map((e) { final i = e.key; final (name, val) = e.value; return BarChartGroupData(x: i, barRods: [BarChartRodData(toY: val.toDouble(), color: AppTheme.infoBlue, width: 24, borderRadius: BorderRadius.circular(4))]); }).toList())));
  }

  Widget _buildUserEngagementChart() {
    final data = [('नए', 120), ('वापसी', 85), ('सक्रिय', 342), ('निष्क्रिय', 120)];
    return _ChartCard(title: 'उपयोगकर्ता जुड़ाव', subtitle: 'इस महीने', child: SizedBox(height: 280, child: BarChart(BarChartData(alignment: BarChartAlignment.spaceAround, maxY: 400, titlesData: FlTitlesData(leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, reservedSize: 40, getTitlesWidget: (v, m) => Text(v.toInt().toString(), style: TextStyle(fontSize: 10)))), bottomTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, getTitlesWidget: (v, m) { if (v.toInt() >= data.length) return Text(''); return Text(data[v.toInt()].$1, style: TextStyle(fontSize: 10)); }))), gridData: FlGridData(show: true, drawVerticalLine: false), borderData: FlBorderData(show: false), barGroups: data.asMap().entries.map((e) { final i = e.key; final (name, val) = e.value; final colors = [AppTheme.primaryOrange, AppTheme.successGreen, AppTheme.infoBlue, AppTheme.textHint]; return BarChartGroupData(x: i, barRods: [BarChartRodData(toY: val.toDouble(), color: colors[i], width: 22, borderRadius: BorderRadius.circular(4))]); }).toList())));
  }

  Widget _buildLocationHeatmap() {
    final locations = [('दानापुर', 28), ('गांधी मैदान', 22), ('बोरिंग रोड', 18), ('कंकड़बाग', 15), ('राजेंद्र नगर', 12), ('पटना सिटी', 10), ('दानापुर स्टेशन', 8), ('बेली रोड', 7), ('अन्य', 34)];
    return _ChartCard(title: 'स्थान-वार शिकायतें', subtitle: 'टॉप 9 क्षेत्र', child: SizedBox(height: 300, child: ListView.separated(itemCount: locations.length, separatorBuilder: (_, __) => Divider(height: 1, color: AppTheme.dividerColor), itemBuilder: (context, index) {
      final (name, count) = locations[index];
      final pct = count / 154.0;
      return Padding(padding: EdgeInsets.symmetric(vertical: 12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [Text(name, style: TextStyle(fontWeight: FontWeight.w500)), Text('$count (${
        (pct * 100).toStringAsFixed(1)}%)', style: TextStyle(fontSize: 12, color: AppTheme.textSecondary))]),
        SizedBox(height: 6),
        Stack(children: [Container(height: 8, decoration: BoxDecoration(color: AppTheme.dividerColor, borderRadius: BorderRadius.circular(4))), FractionallySizedBox(widthFactor: pct, child: Container(height: 8, decoration: BoxDecoration(gradient: AppTheme.primaryGradient, borderRadius: BorderRadius.circular(4))))]),
      ]));
    })));
  }

  Widget _buildLanguageDistribution() {
    final langs = [('हिंदी', 52), ('हिंग्लिश', 24), ('अंग्रेजी', 15), ('भोजपुरी', 6), ('मैथिली', 3)];
    return _ChartCard(title: 'भाषा वितरण', subtitle: 'उपयोगकर्ता पसंद', child: Row(children: langs.map((l) { final (name, pct) = l; final width = pct / 100.0; return Expanded(child: Padding(padding: EdgeInsets.symmetric(horizontal: 8), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(name, style: TextStyle(fontWeight: FontWeight.w600)), SizedBox(height: 8), Stack(children: [Container(height: 12, decoration: BoxDecoration(color: AppTheme.dividerColor, borderRadius: BorderRadius.circular(6))), FractionallySizedBox(widthFactor: width, child: Container(height: 12, decoration: BoxDecoration(gradient: AppTheme.primaryGradient, borderRadius: BorderRadius.circular(6))))]), SizedBox(height: 4), Text('$pct%', style: TextStyle(fontSize: 12, color: AppTheme.textSecondary))]))); }).toList()));
  }
}

class _ChartCard extends StatelessWidget {
  final String title;
  final String subtitle;
  final Widget child;

  const _ChartCard({required this.title, required this.subtitle, required this.child});

  @override
  Widget build(BuildContext context) {
    return Container(padding: EdgeInsets.all(20), decoration: BoxDecoration(color: AppTheme.surfaceWhite, borderRadius: BorderRadius.circular(16), border: Border.all(color: AppTheme.dividerColor), boxShadow: AppTheme.cardShadow), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Row(children: [Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(title, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)), Text(subtitle, style: TextStyle(fontSize: 12, color: AppTheme.textSecondary))])), IconButton(icon: Icon(Icons.download_rounded, color: AppTheme.primaryOrange), onPressed: {})]), SizedBox(height: 16), child]));
  }
}