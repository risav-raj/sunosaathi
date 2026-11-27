import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/logger.dart';

class ComplaintManagementScreen extends ConsumerStatefulWidget {
  const ComplaintManagementScreen({super.key});

  @override
  ConsumerState<ComplaintManagementScreen> createState() => _ComplaintManagementScreenState();
}

class _ComplaintManagementScreenState extends ConsumerState<ComplaintManagementScreen> {
  String _searchQuery = '';
  String _statusFilter = 'all';
  String _categoryFilter = 'all';
  int _currentPage = 0;
  final int _itemsPerPage = 10;

  final List<Map<String, dynamic>> _allComplaints = [
    {'id': 'SS-2026-0001', 'category': 'road_damage', 'title': 'सड़क में बड़ा गड्ढा', 'location': 'दानापुर, पटना', 'status': 'in_progress', 'date': '25 Nov 2026', 'user': 'राम कुमार', 'phone': '9876543210', 'description': 'मुख्य सड़क पर बड़ा गड्ढा है जिससे दुर्घटना हो सकती है', 'hasImage': true},
    {'id': 'SS-2026-0002', 'category': 'streetlight', 'title': 'स्ट्रीटलाइट नहीं जल रही', 'location': 'गांधी मैदान के पास', 'status': 'resolved', 'date': '20 Nov 2026', 'user': 'सुनीता देवी', 'phone': '9876543211', 'description': 'पिछले 2 हफ्ते से स्ट्रीटलाइट बंद है', 'hasImage': true},
    {'id': 'SS-2026-0003', 'category': 'water_supply', 'title': 'पानी का रिसाव', 'location': 'बोरिंग रोड, पटना', 'status': 'assigned', 'date': '15 Nov 2026', 'user': 'मोहन प्रसाद', 'phone': '9876543212', 'description': 'पाइप लाइन से पानी बह रहा है', 'hasImage': false},
    {'id': 'SS-2026-0004', 'category': 'garbage', 'title': 'कचरा डिब्बा भरा हुआ', 'location': 'कंकड़बाग, पटना', 'status': 'under_review', 'date': '10 Nov 2026', 'user': 'गीता सिंह', 'phone': '9876543213', 'description': 'कचरा डिब्बा ओवरफ्लो हो रहा है', 'hasImage': true},
    {'id': 'SS-2026-0005', 'category': 'road_damage', 'title': 'फुटपाथ टूटा हुआ', 'location': 'राजेंद्र नगर', 'status': 'submitted', 'date': '08 Nov 2026', 'user': 'अमित कुमार', 'phone': '9876543214', 'description': 'फुटपाथ की टाइलें उखड़ गई हैं', 'hasImage': false},
    {'id': 'SS-2026-0006', 'category': 'streetlight', 'title': 'खंभा झुका हुआ', 'location': 'बेली रोड', 'status': 'rejected', 'date': '05 Nov 2026', 'user': 'राहुल शर्मा', 'phone': '9876543215', 'description': 'स्ट्रीटलाइट का खंभा झुक गया है', 'hasImage': true},
    {'id': 'SS-2026-0007', 'category': 'water_supply', 'title': 'गंदा पानी आ रहा', 'location': 'पटना सिटी', 'status': 'in_progress', 'date': '02 Nov 2026', 'user': 'पूनम देवी', 'phone': '9876543216', 'description': 'नल से गंदा/मटमैला पानी आ रहा है', 'hasImage': true},
    {'id': 'SS-2026-0008', 'category': 'garbage', 'title': 'सार्वजनिक जगह कचरा', 'location': 'दानापुर स्टेशन', 'status': 'assigned', 'date': '30 Oct 2026', 'user': 'विकास कुमार', 'phone': '9876543217', 'description': 'स्टेशन के पास कचरा फैला हुआ है', 'hasImage': false},
  ];

  List<Map<String, dynamic>> get _filteredComplaints {
    return _allComplaints.where((c) {
      final matchesSearch = c['id'].toLowerCase().contains(_searchQuery.toLowerCase()) ||
          c['title'].toLowerCase().contains(_searchQuery.toLowerCase()) ||
          c['location'].toLowerCase().contains(_searchQuery.toLowerCase()) ||
          c['user'].toLowerCase().contains(_searchQuery.toLowerCase());
      final matchesStatus = _statusFilter == 'all' || c['status'] == _statusFilter;
      final matchesCategory = _categoryFilter == 'all' || c['category'] == _categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    }).toList();
  }

  List<Map<String, dynamic>> get _paginatedComplaints {
    final start = _currentPage * _itemsPerPage;
    final end = start + _itemsPerPage;
    return _filteredComplaints.sublist(start, end.clamp(0, _filteredComplaints.length));
  }

  int get _totalPages => (_filteredComplaints.length / _itemsPerPage).ceil();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.backgroundGradient),
        child: SafeArea(
          child: Row(
            children: [
              _buildSideNav(1),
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
                              Text('शिकायत प्रबंधन', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
                              Text('सभी शिकायतें देखें, फ़िल्टर करें और स्टेटस अपडेट करें', style: TextStyle(color: AppTheme.textSecondary)),
                            ],
                          ),
                          Container(
                            padding: EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                            decoration: BoxDecoration(color: AppTheme.warningOrange.withOpacity(0.15), borderRadius: BorderRadius.circular(20)),
                            child: Text('कुल: ${_filteredComplaints.length}', style: TextStyle(color: AppTheme.warningOrange, fontWeight: FontWeight.w600)),
                          ),
                        ],
                      ).animate().fadeIn().slideY(begin: -0.2),

                      const SizedBox(height: 24),

                      // Filters
                      _buildFilters().animate().fadeIn(delay: 100.ms).slideX(begin: -0.2),

                      const SizedBox(height: 24),

                      // Table
                      _buildComplaintsTable().animate().fadeIn(delay: 200.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Pagination
                      _buildPagination().animate().fadeIn(delay: 300.ms),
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

    return Container(
      width: 260,
      height: double.infinity,
      decoration: BoxDecoration(color: AppTheme.surfaceWhite, border: Border(right: BorderSide(color: AppTheme.dividerColor)), boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 20, offset: Offset(4, 0))]),
      child: Column(
        children: [
          Container(height: 80, padding: EdgeInsets.all(16), decoration: BoxDecoration(border: Border(bottom: BorderSide(color: AppTheme.dividerColor))), child: Row(children: [Container(width: 40, height: 40, decoration: BoxDecoration(gradient: AppTheme.primaryGradient, borderRadius: BorderRadius.circular(10)), child: Icon(Icons.admin_panel_settings_rounded, color: Colors.white, size: 22)), SizedBox(width: 12), Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [Text('Suno Saathi', style: TextStyle(fontWeight: FontWeight.w700, color: AppTheme.textPrimary, fontSize: 16)), Text('Admin', style: TextStyle(color: AppTheme.textSecondary, fontSize: 12))])])),
          Expanded(child: ListView.builder(padding: EdgeInsets.symmetric(vertical: 8), itemCount: navItems.length, itemBuilder: (context, index) {
            final item = navItems[index];
            final isSelected = selectedIndex == index;
            return ListTile(leading: Container(width: 36, height: 36, decoration: BoxDecoration(gradient: isSelected ? AppTheme.primaryGradient : LinearGradient(colors: [AppTheme.secondaryCream, AppTheme.secondaryCream]), borderRadius: BorderRadius.circular(10)), child: Icon(item['icon'] as IconData, color: isSelected ? Colors.white : AppTheme.textSecondary, size: 20)), title: Text(item['label'] as String, style: TextStyle(fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500, color: isSelected ? AppTheme.primaryOrange : AppTheme.textPrimary)), selected: isSelected, selectedTileColor: AppTheme.primaryOrange.withOpacity(0.1), onTap: () => context.go(item['route'] as String), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)), contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 4));
          })),
          Padding(padding: EdgeInsets.all(16), child: Column(children: [Container(padding: EdgeInsets.all(12), decoration: BoxDecoration(color: AppTheme.warningOrange.withOpacity(0.1), borderRadius: BorderRadius.circular(12), border: Border.all(color: AppTheme.warningOrange.withOpacity(0.3))), child: Row(children: [Icon(Icons.warning_amber_rounded, color: AppTheme.warningOrange, size: 20), SizedBox(width: 8), Expanded(child: Text('डेमो मोड: डेटा सिम्युलेटेड है', style: TextStyle(color: AppTheme.warningOrange, fontSize: 12, fontWeight: FontWeight.w500)))]), SizedBox(height: 12), TextButton.icon(onPressed: () => context.go('/home'), icon: Icon(Icons.logout_rounded, size: 18, color: AppTheme.errorRed), label: Text('लॉग आउट', style: TextStyle(color: AppTheme.errorRed)))])),
        ],
      ),
    );
  }

  Widget _buildFilters() {
    return Container(
      padding: EdgeInsets.all(20),
      decoration: BoxDecoration(color: AppTheme.surfaceWhite, borderRadius: BorderRadius.circular(16), border: Border.all(color: AppTheme.dividerColor), boxShadow: AppTheme.cardShadow),
      child: Column(
        children: [
          Row(children: [
            Expanded(child: TextField(decoration: InputDecoration(hintText: 'खोजें (ID, शीर्षक, स्थान, उपयोगकर्ता)', prefixIcon: Icon(Icons.search_rounded), border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)), contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 14)), onChanged: (v) => setState(() { _searchQuery = v; _currentPage = 0; }))),
            SizedBox(width: 16),
            DropdownButton<String>(value: _statusFilter, items: ['all', 'submitted', 'under_review', 'assigned', 'in_progress', 'resolved', 'rejected'].map((s) {
              final status = s == 'all' ? null : AppConstants.complaintStatuses.firstWhere((st) => st.id == s);
              return DropdownMenuItem(value: s, child: Text(status?.nameHi ?? 'सभी स्टेटस'));
            }).toList(), onChanged: (v) => setState(() { _statusFilter = v!; _currentPage = 0; }), underline: SizedBox()),
            SizedBox(width: 12),
            DropdownButton<String>(value: _categoryFilter, items: ['all', ...AppConstants.complaintCategories.map((c) => c.id)].map((c) {
              final cat = c == 'all' ? null : AppConstants.complaintCategories.firstWhere((cat) => cat.id == c);
              return DropdownMenuItem(value: c, child: Text(cat?.nameHi ?? 'सभी श्रेणियां'));
            }).toList(), onChanged: (v) => setState(() { _categoryFilter = v!; _currentPage = 0; }), underline: SizedBox()),
          ]),
        ],
      ),
    );
  }

  Widget _buildComplaintsTable() {
    if (_filteredComplaints.isEmpty) {
      return Container(
        padding: EdgeInsets.all(48),
        decoration: BoxDecoration(color: AppTheme.surfaceWhite, borderRadius: BorderRadius.circular(16), border: Border.all(color: AppTheme.dividerColor)),
        child: Center(child: Column(children: [Icon(Icons.search_off_rounded, size: 48, color: AppTheme.textHint), SizedBox(height: 16), Text('कोई शिकायत नहीं मिली', style: TextStyle(fontSize: 18, color: AppTheme.textSecondary))])),
      );
    }

    return Container(
      decoration: BoxDecoration(color: AppTheme.surfaceWhite, borderRadius: BorderRadius.circular(16), border: Border.all(color: AppTheme.dividerColor), boxShadow: AppTheme.cardShadow),
      child: Column(children: [
        Container(
          padding: EdgeInsets.all(16),
          decoration: BoxDecoration(color: AppTheme.secondaryCream, borderRadius: BorderRadius.vertical(top: Radius.circular(16)), border: Border(bottom: BorderSide(color: AppTheme.dividerColor))),
          child: Row(children: [
            Expanded(flex: 2, child: Text('शिकायत ID', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textSecondary, fontSize: 13))),
            Expanded(flex: 2, child: Text('श्रेणी', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textSecondary, fontSize: 13))),
            Expanded(flex: 3, child: Text('शीर्षक / स्थान', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textSecondary, fontSize: 13))),
            Expanded(flex: 2, child: Text('उपयोगकर्ता', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textSecondary, fontSize: 13))),
            Expanded(flex: 2, child: Text('स्टेटस', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textSecondary, fontSize: 13))),
            Expanded(child: Text('तारीख', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textSecondary, fontSize: 13))),
            SizedBox(width: 100),
          ]),
        ),
        ..._paginatedComplaints.asMap().entries.map((entry) {
          final index = entry.key;
          final c = entry.value;
          final category = AppConstants.complaintCategories.firstWhere((cat) => cat.id == c['category']);
          final status = AppConstants.complaintStatuses.firstWhere((st) => st.id == c['status']);
          return Container(
            padding: EdgeInsets.all(16),
            decoration: BoxDecoration(border: Border(bottom: index == _paginatedComplaints.length - 1 ? BorderSide.none : BorderSide(color: AppTheme.dividerColor))),
            child: Row(children: [
              Expanded(flex: 2, child: Text(c['id'], style: TextStyle(fontFamily: 'monospace', fontSize: 12, fontWeight: FontWeight.w600))),
              Expanded(flex: 2, child: Row(children: [Container(width: 8, height: 8, decoration: BoxDecoration(color: category.color, shape: BoxShape.circle)), SizedBox(width: 8), Text(category.nameHi, style: TextStyle(fontSize: 12))])),
              Expanded(flex: 3, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(c['title'], style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500)), Text(c['location'], style: TextStyle(fontSize: 11, color: AppTheme.textHint))])),
              Expanded(flex: 2, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(c['user'], style: TextStyle(fontSize: 12)), Text(c['phone'], style: TextStyle(fontSize: 11, color: AppTheme.textHint, fontFamily: 'monospace'))])),
              Expanded(flex: 2, child: Container(padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4), decoration: BoxDecoration(color: status.color.withOpacity(0.15), borderRadius: BorderRadius.circular(4)), child: Text(status.nameHi, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: status.color), textAlign: TextAlign.center))),
              Expanded(child: Text(c['date'], style: TextStyle(fontSize: 12, color: AppTheme.textHint))),
              SizedBox(width: 100, child: Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                IconButton(icon: Icon(Icons.visibility_rounded, size: 18, color: AppTheme.infoBlue), onPressed: () {}, tooltip: 'विवरण'),
                IconButton(icon: Icon(Icons.edit_rounded, size: 18, color: AppTheme.warningOrange), onPressed: () => _showStatusDialog(c), tooltip: 'स्टेटस बदलें'),
              ])),
            ]),
          );
        }),
      ]),
    );
  }

  Widget _buildPagination() {
    if (_totalPages <= 1) return SizedBox();
    return Row(mainAxisAlignment: MainAxisAlignment.center, children: [
      IconButton(onPressed: _currentPage > 0 ? () => setState(() => _currentPage--) : null, icon: Icon(Icons.chevron_left_rounded)),
      ...List.generate(_totalPages.clamp(0, 5), (i) {
        final page = _totalPages > 5 && _currentPage > 2 ? _currentPage - 2 + i : i;
        if (page >= _totalPages) return SizedBox();
        return Padding(padding: EdgeInsets.symmetric(horizontal: 4), child: ElevatedButton(onPressed: () => setState(() => _currentPage = page), style: ElevatedButton.styleFrom(minimumSize: Size(40, 40), padding: EdgeInsets.zero, backgroundColor: _currentPage == page ? AppTheme.primaryOrange : Colors.transparent, foregroundColor: _currentPage == page ? Colors.white : AppTheme.textPrimary), child: Text('${page + 1}'))).animate().scale(duration: 200.ms);
      }),
      IconButton(onPressed: _currentPage < _totalPages - 1 ? () => setState(() => _currentPage++) : null, icon: Icon(Icons.chevron_right_rounded)),
    ]);
  }

  void _showStatusDialog(Map<String, dynamic> complaint) {
    String newStatus = complaint['status'];
    showDialog(context: context, builder: (context) => StatefulBuilder(builder: (context, setState) => AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      title: Text('स्टेटस अपडेट: ${complaint['id']}'),
      content: Column(mainAxisSize: MainAxisSize.min, children: AppConstants.complaintStatuses.map((s) => RadioListTile(value: s.id, groupValue: newStatus, onChanged: (v) => setState(() => newStatus = v!), title: Text(s.nameHi), subtitle: Text(s.name), activeColor: s.color)).toList()),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: Text('रद्द करें')),
        ElevatedButton(onPressed: () { Navigator.pop(context); ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('स्टेटस अपडेट: $newStatus (डेमो: सर्वर पर नहीं भेजा गया)'))); }, child: Text('अपडेट करें')),
      ],
    )));
  }
}