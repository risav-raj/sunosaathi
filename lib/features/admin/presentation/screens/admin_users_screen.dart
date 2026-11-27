import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';

class AdminUsersScreen extends ConsumerStatefulWidget {
  const AdminUsersScreen({super.key});

  @override
  ConsumerState<AdminUsersScreen> createState() => _AdminUsersScreenState();
}

class _AdminUsersScreenState extends ConsumerState<AdminUsersScreen> {
  String _searchQuery = '';
  String _filterRole = 'all';
  String _filterStatus = 'all';

  final List<Map<String, dynamic>> _mockUsers = [
    {
      'id': 'usr_001',
      'name': 'राजेश कुमार',
      'email': 'rajesh@example.com',
      'phone': '+91 98765 43210',
      'role': 'citizen',
      'status': 'active',
      'language': 'hi',
      'complaints': 12,
      'joined': '2024-01-15',
      'lastActive': '2024-12-20',
      'avatar': 'RK',
    },
    {
      'id': 'usr_002',
      'name': 'Priya Sharma',
      'email': 'priya@example.com',
      'phone': '+91 98765 43211',
      'role': 'citizen',
      'status': 'active',
      'language': 'en',
      'complaints': 8,
      'joined': '2024-02-20',
      'lastActive': '2024-12-18',
      'avatar': 'PS',
    },
    {
      'id': 'usr_003',
      'name': 'अमित सिंह',
      'email': 'amit@example.com',
      'phone': '+91 98765 43212',
      'role': 'citizen',
      'status': 'inactive',
      'language': 'bho',
      'complaints': 3,
      'joined': '2024-03-10',
      'lastActive': '2024-11-05',
      'avatar': 'AS',
    },
    {
      'id': 'usr_004',
      'name': 'Sita Devi',
      'email': 'sita@example.com',
      'phone': '+91 98765 43213',
      'role': 'citizen',
      'status': 'active',
      'language': 'mai',
      'complaints': 15,
      'joined': '2024-01-05',
      'lastActive': '2024-12-22',
      'avatar': 'SD',
    },
    {
      'id': 'usr_005',
      'name': 'Admin User',
      'email': 'admin@sunosaathi.in',
      'phone': '+91 98765 43200',
      'role': 'admin',
      'status': 'active',
      'language': 'hi',
      'complaints': 0,
      'joined': '2023-12-01',
      'lastActive': '2024-12-22',
      'avatar': 'AU',
    },
    {
      'id': 'usr_006',
      'name': 'Rahul Verma',
      'email': 'rahul@example.com',
      'phone': '+91 98765 43214',
      'role': 'citizen',
      'status': 'suspended',
      'language': 'hing',
      'complaints': 1,
      'joined': '2024-06-15',
      'lastActive': '2024-12-01',
      'avatar': 'RV',
    },
  ];

  @override
  Widget build(BuildContext context) {
    final filteredUsers = _mockUsers.where((user) {
      final matchesSearch = user['name'].toString().toLowerCase().contains(_searchQuery.toLowerCase()) ||
          user['email'].toString().toLowerCase().contains(_searchQuery.toLowerCase()) ||
          user['phone'].toString().contains(_searchQuery);
      final matchesRole = _filterRole == 'all' || user['role'] == _filterRole;
      final matchesStatus = _filterStatus == 'all' || user['status'] == _filterStatus;
      return matchesSearch && matchesRole && matchesStatus;
    }).toList();

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.backgroundGradient),
        child: SafeArea(
          child: Row(
            children: [
              _buildSideNav(3),
              Expanded(
                child: Column(
                  children: [
                    // Header
                    Container(
                      padding: const EdgeInsets.all(24),
                      decoration: BoxDecoration(
                        color: AppTheme.surfaceWhite,
                        border: Border(bottom: BorderSide(color: AppTheme.dividerColor)),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('उपयोगकर्ता प्रबंधन', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
                                Text('सभी पंजीकृत उपयोगकर्ताओं को देखें और प्रबंधित करें', style: TextStyle(color: AppTheme.textSecondary)),
                              ],
                            ),
                          ),
                          _buildStatsChips(),
                        ],
                      ),
                    ),

                    // Filters
                    Container(
                      padding: const EdgeInsets.all(24),
                      decoration: BoxDecoration(
                        color: AppTheme.surfaceWhite,
                        border: Border(bottom: BorderSide(color: AppTheme.dividerColor)),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: TextField(
                              decoration: InputDecoration(
                                hintText: 'नाम, ईमेल, फोन से खोजें...',
                                prefixIcon: Icon(Icons.search_rounded, color: AppTheme.textHint),
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                                filled: true,
                                fillColor: AppTheme.secondaryCream,
                              ),
                              onChanged: (v) => setState(() => _searchQuery = v),
                            ),
                          ),
                          const SizedBox(width: 16),
                          _buildFilterDropdown('भूमिका', _filterRole, ['all', 'citizen', 'admin'], (v) => setState(() => _filterRole = v!)),
                          const SizedBox(width: 16),
                          _buildFilterDropdown('स्थिति', _filterStatus, ['all', 'active', 'inactive', 'suspended'], (v) => setState(() => _filterStatus = v!)),
                        ],
                      ),
                    ),

                    // Users Table
                    Expanded(
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.all(24),
                        child: _buildUsersTable(filteredUsers),
                      ),
                    ),
                  ],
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

  Widget _buildStatsChips() {
    final activeCount = _mockUsers.where((u) => u['status'] == 'active').length;
    final adminCount = _mockUsers.where((u) => u['role'] == 'admin').length;
    return Row(
      children: [
        _buildStatChip('कुल', _mockUsers.length.toString(), Icons.people_rounded),
        const SizedBox(width: 8),
        _buildStatChip('सक्रिय', activeCount.toString(), Icons.check_circle_rounded, AppTheme.successGreen),
        const SizedBox(width: 8),
        _buildStatChip('एडमिन', adminCount.toString(), Icons.admin_panel_settings_rounded, AppTheme.infoBlue),
      ],
    );
  }

  Widget _buildStatChip(String label, String value, IconData icon, [Color? color]) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        gradient: LinearGradient(colors: [(color ?? AppTheme.primaryOrange).withOpacity(0.15), (color ?? AppTheme.primaryOrange).withOpacity(0.05)]),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: (color ?? AppTheme.primaryOrange).withOpacity(0.3)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 16, color: color ?? AppTheme.primaryOrange),
          const SizedBox(width: 6),
          Text('$label: $value', style: TextStyle(fontWeight: FontWeight.w600, color: color ?? AppTheme.primaryOrange, fontSize: 13)),
        ],
      ),
    );
  }

  Widget _buildFilterDropdown(String label, String value, List<String> options, ValueChanged<String?> onChanged) {
    return DropdownButtonFormField<String>(
      value: value,
      decoration: InputDecoration(
        labelText: label,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
        filled: true,
        fillColor: AppTheme.secondaryCream,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      ),
      items: options.map((o) => DropdownMenuItem(
        value: o,
        child: Text(o == 'all' ? 'सभी' : o == 'citizen' ? 'नागरिक' : o == 'admin' ? 'एडमिन' : o == 'active' ? 'सक्रिय' : o == 'inactive' ? 'निष्क्रिय' : 'निलंबित'),
      )).toList(),
      onChanged: onChanged,
    );
  }

  Widget _buildUsersTable(List<Map<String, dynamic>> users) {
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
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: AppTheme.secondaryCream,
              borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
              border: Border(bottom: BorderSide(color: AppTheme.dividerColor)),
            ),
            child: Row(
              children: [
                _tableHeader('उपयोगकर्ता', flex: 3),
                _tableHeader('भूमिका', flex: 1),
                _tableHeader('स्थिति', flex: 1),
                _tableHeader('भाषा', flex: 1),
                _tableHeader('शिकायतें', flex: 1),
                _tableHeader('शामिल हुए', flex: 1),
                _tableHeader('अंतिम सक्रिय', flex: 1),
                _tableHeader('कार्य', flex: 1),
              ],
            ),
          ),
          // Rows
          ...users.asMap().entries.map((entry) {
            final index = entry.key;
            final user = entry.value;
            return Container(
              decoration: BoxDecoration(
                border: Border(bottom: BorderSide(color: index == users.length - 1 ? Colors.transparent : AppTheme.dividerColor)),
              ),
              child: Row(
                children: [
                  _tableCell(_buildUserInfo(user), flex: 3),
                  _tableCell(_buildRoleBadge(user['role']), flex: 1),
                  _tableCell(_buildStatusBadge(user['status']), flex: 1),
                  _tableCell(Text(_getLanguageName(user['language']), style: TextStyle(fontSize: 13)), flex: 1),
                  _tableCell(Text('${user['complaints']}', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13)), flex: 1),
                  _tableCell(Text(user['joined'], style: TextStyle(fontSize: 13, color: AppTheme.textSecondary)), flex: 1),
                  _tableCell(Text(user['lastActive'], style: TextStyle(fontSize: 13, color: AppTheme.textSecondary)), flex: 1),
                  _tableCell(_buildActionButtons(user), flex: 1),
                ],
              ),
            );
          }),
          if (users.isEmpty)
            Container(
              padding: const EdgeInsets.all(40),
              child: Center(
                child: Column(
                  children: [
                    Icon(Icons.people_outline_rounded, size: 48, color: AppTheme.textHint),
                    const SizedBox(height: 16),
                    Text('कोई उपयोगकर्ता नहीं मिला', style: TextStyle(color: AppTheme.textSecondary, fontSize: 16)),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _tableHeader(String text, {required int flex}) {
    return Expanded(
      flex: flex,
      child: Text(text, style: TextStyle(fontWeight: FontWeight.w600, fontSize: 12, color: AppTheme.textSecondary)),
    );
  }

  Widget _tableCell(Widget child, {required int flex}) {
    return Expanded(
      flex: flex,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: child,
      ),
    );
  }

  Widget _buildUserInfo(Map<String, dynamic> user) {
    return Row(
      children: [
        CircleAvatar(
          radius: 20,
          backgroundColor: AppTheme.primaryOrange.withOpacity(0.2),
          child: Text(user['avatar'], style: TextStyle(color: AppTheme.primaryOrange, fontWeight: FontWeight.w700, fontSize: 14)),
        ),
        const SizedBox(width: 12),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(user['name'], style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
            Text(user['email'], style: TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
            Text(user['phone'], style: TextStyle(fontSize: 11, color: AppTheme.textHint)),
          ],
        ),
      ],
    );
  }

  Widget _buildRoleBadge(String role) {
    final isAdmin = role == 'admin';
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: isAdmin ? AppTheme.infoBlue.withOpacity(0.15) : AppTheme.primaryOrange.withOpacity(0.15),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        isAdmin ? 'एडमिन' : 'नागरिक',
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: isAdmin ? AppTheme.infoBlue : AppTheme.primaryOrange,
        ),
      ),
    );
  }

  Widget _buildStatusBadge(String status) {
    Color color;
    String label;
    switch (status) {
      case 'active':
        color = AppTheme.successGreen;
        label = 'सक्रिय';
        break;
      case 'inactive':
        color = AppTheme.textHint;
        label = 'निष्क्रिय';
        break;
      case 'suspended':
        color = AppTheme.errorRed;
        label = 'निलंबित';
        break;
      default:
        color = AppTheme.textHint;
        label = status;
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.15),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(label, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: color)),
    );
  }

  Widget _buildActionButtons(Map<String, dynamic> user) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        IconButton(
          icon: Icon(Icons.visibility_rounded, size: 18, color: AppTheme.infoBlue),
          onPressed: () => _viewUser(user),
          tooltip: 'विवरण देखें',
        ),
        IconButton(
          icon: Icon(Icons.edit_rounded, size: 18, color: AppTheme.primaryOrange),
          onPressed: () => _editUser(user),
          tooltip: 'संपादित करें',
        ),
        PopupMenuButton<String>(
          icon: Icon(Icons.more_vert_rounded, size: 18, color: AppTheme.textHint),
          onSelected: (value) => _handleUserAction(value, user),
          itemBuilder: (context) => [
            PopupMenuItem(value: 'suspend', child: Text(user['status'] == 'suspended' ? 'बहाल करें' : 'निलंबित करें')),
            PopupMenuItem(value: 'reset_password', child: Text('पासवर्ड रीसेट करें')),
            PopupMenuItem(value: 'export', child: Text('डेटा निर्यात करें')),
            PopupMenuItem(value: 'delete', child: Text('हटाएं', style: TextStyle(color: AppTheme.errorRed))),
          ],
        ),
      ],
    );
  }

  String _getLanguageName(String code) {
    return AppConstants.supportedLanguages[code] ?? code;
  }

  void _viewUser(Map<String, dynamic> user) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('उपयोगकर्ता विवरण'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _detailRow('नाम', user['name']),
              _detailRow('ईमेल', user['email']),
              _detailRow('फोन', user['phone']),
              _detailRow('भूमिका', user['role'] == 'admin' ? 'एडमिन' : 'नागरिक'),
              _detailRow('स्थिति', _getStatusLabel(user['status'])),
              _detailRow('भाषा', _getLanguageName(user['language'])),
              _detailRow('शिकायतें', '${user['complaints']}'),
              _detailRow('शामिल हुए', user['joined']),
              _detailRow('अंतिम सक्रिय', user['lastActive']),
            ],
          ),
        ),
        actions: [TextButton(onPressed: () => Navigator.pop(context), child: Text('बंद करें'))],
      ),
    );
  }

  Widget _detailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          SizedBox(width: 100, child: Text(label, style: TextStyle(color: AppTheme.textSecondary, fontSize: 13))),
          Text(value, style: TextStyle(fontWeight: FontWeight.w500, fontSize: 13)),
        ],
      ),
    );
  }

  String _getStatusLabel(String status) {
    switch (status) {
      case 'active': return 'सक्रिय';
      case 'inactive': return 'निष्क्रिय';
      case 'suspended': return 'निलंबित';
      default: return status;
    }
  }

  void _editUser(Map<String, dynamic> user) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('संपादन सुविधा जल्द आ रही है'), backgroundColor: AppTheme.primaryOrange),
    );
  }

  void _handleUserAction(String action, Map<String, dynamic> user) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('$action कार्यान्वित किया जा रहा है...'), backgroundColor: AppTheme.infoBlue),
    );
  }
}