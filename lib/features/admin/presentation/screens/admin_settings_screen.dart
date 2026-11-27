import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';

class AdminSettingsScreen extends ConsumerStatefulWidget {
  const AdminSettingsScreen({super.key});

  @override
  ConsumerState<AdminSettingsScreen> createState() => _AdminSettingsScreenState();
}

class _AdminSettingsScreenState extends RefState<AdminSettingsScreen> {
  bool _maintenanceMode = false;
  bool _allowRegistrations = true;
  bool _requireEmailVerification = false;
  bool _enableAnalytics = true;
  bool _enableCrashlytics = true;
  String _defaultLanguage = 'hi';
  int _maxPhotoSize = 5; // MB
  int _complaintRetentionDays = 730; // 2 years
  String _adminEmail = 'admin@sunosaathi.in';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.backgroundGradient),
        child: SafeArea(
          child: Row(
            children: [
              _buildSideNav(4),
              Expanded(
                child: SingleChildScrollView(
                  physics: const BouncingScrollPhysics(),
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Header
                      Row(
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('सेटिंग्स', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
                              Text('ऐप कॉन्फ़िगरेशन और प्रशासन सेटिंग्स', style: TextStyle(color: AppTheme.textSecondary)),
                            ],
                          ),
                          const Spacer(),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                            decoration: BoxDecoration(
                              color: AppTheme.warningOrange.withOpacity(0.15),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(color: AppTheme.warningOrange.withOpacity(0.3)),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.warning_amber_rounded, size: 16, color: AppTheme.warningOrange),
                                const SizedBox(width: 6),
                                Text('डेमो मोड', style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.warningOrange, fontSize: 12)),
                              ],
                            ),
                          ),
                        ],
                      ).animate().fadeIn().slideY(begin: -0.2),

                      const SizedBox(height: 24),

                      // General Settings
                      _buildSection('सामान्य सेटिंग्स', [
                        _buildSwitchTile(
                          'रखरखाव मोड',
                          'ऐप को अस्थायी रूप से नए पंजीकरण और शिकायतों के लिए बंद करें',
                          Icons.construction_rounded,
                          _maintenanceMode,
                          (v) => setState(() => _maintenanceMode = v),
                        ),
                        _buildSwitchTile(
                          'नए पंजीकरण अनुमति दें',
                          'नए उपयोगकर्ताओं को साइन अप करने की अनुमति दें',
                          Icons.person_add_rounded,
                          _allowRegistrations,
                          (v) => setState(() => _allowRegistrations = v),
                        ),
                        _buildSwitchTile(
                          'ईमेल सत्यापन आवश्यक',
                          'नए उपयोगकर्ताओं को ईमेल सत्यापित करना होगा',
                          Icons.verified_rounded,
                          _requireEmailVerification,
                          (v) => setState(() => _requireEmailVerification = v),
                        ),
                        _buildDropdownTile(
                          'डिफ़ॉल्ट भाषा',
                          'नए उपयोगकर्ताओं के लिए डिफ़ॉल्ट भाषा',
                          Icons.language_rounded,
                          _defaultLanguage,
                          AppConstants.supportedLanguages.entries.map((e) => e.key).toList(),
                          (v) => setState(() => _defaultLanguage = v!),
                        ),
                        _buildNumberTile(
                          'अधिकतम फोटो आकार (MB)',
                          'अपलोड की जा सकने वाली अधिकतम फोटो आकार',
                          Icons.image_rounded,
                          _maxPhotoSize,
                          1,
                          20,
                          (v) => setState(() => _maxPhotoSize = v),
                        ),
                        _buildNumberTile(
                          'शिकायत प्रतिधारण (दिन)',
                          'शिकायत डेटा को कितने दिनों तक रखना है',
                          Icons.schedule_rounded,
                          _complaintRetentionDays,
                          30,
                          3650,
                          (v) => setState(() => _complaintRetentionDays = v),
                        ),
                      ]).animate().fadeIn(delay: 100.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Feature Flags
                      _buildSection('फीचर फ्लैग्स', [
                        _buildSwitchTile(
                          'एनालिटिक्स सक्षम करें',
                          'उपयोग विश्लेषण एकत्र करें और रिपोर्ट करें',
                          Icons.analytics_rounded,
                          _enableAnalytics,
                          (v) => setState(() => _enableAnalytics = v),
                        ),
                        _buildSwitchTile(
                          'Crashlytics सक्षम करें',
                          'क्रैश रिपोर्टिंग और प्रदर्शन निगरानी',
                          Icons.bug_report_rounded,
                          _enableCrashlytics,
                          (v) => setState(() => _enableCrashlytics = v),
                        ),
                        _buildSwitchTile(
                          'आवाज़ सहायक सक्षम करें',
                          'आवाज़-आधारित शिकायत दर्ज करने की अनुमति दें',
                          Icons.mic_rounded,
                          true,
                          (v) {},
                        ),
                        _buildSwitchTile(
                          'ऑफ़लाइन मोड सक्षम करें',
                          'ऑफ़लाइन शिकायत कतार और सिंक की अनुमति दें',
                          Icons.cloud_off_rounded,
                          true,
                          (v) {},
                        ),
                        _buildSwitchTile(
                          'बायोमेट्रिक प्रमाणीकरण',
                          'एडमिन पैनल के लिए फिंगरप्रिंट/फेस आईडी',
                          Icons.fingerprint_rounded,
                          true,
                          (v) {},
                        ),
                      ]).animate().fadeIn(delay: 200.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Notification Settings
                      _buildSection('सूचना सेटिंग्स', [
                        _buildTextTile(
                          'एडमिन ईमेल',
                          'महत्वपूर्ण अलर्ट प्राप्त करने के लिए ईमेल',
                          Icons.email_rounded,
                          _adminEmail,
                          (v) => setState(() => _adminEmail = v),
                        ),
                        _buildSwitchTile(
                          'नई शिकायत ईमेल अलर्ट',
                          'हर नई शिकायत पर ईमेल सूचना भेजें',
                          Icons.notifications_email_rounded,
                          true,
                          (v) {},
                        ),
                        _buildSwitchTile(
                          'दैनिक सारांश ईमेल',
                          'दैनिक गतिविधि सारांश प्राप्त करें',
                          Icons.summarize_rounded,
                          true,
                          (v) {},
                        ),
                        _buildSwitchTile(
                          'साप्ताहिक रिपोर्ट ईमेल',
                          'साप्ताहिक विश्लेषण रिपोर्ट प्राप्त करें',
                          Icons.assessment_rounded,
                          true,
                          (v) {},
                        ),
                        _buildSwitchTile(
                          'क्रिटिकल अलर्ट SMS',
                          'महत्वपूर्ण मुद्दों के लिए SMS अलर्ट',
                          Icons.sms_rounded,
                          false,
                          (v) {},
                        ),
                      ]).animate().fadeIn(delay: 300.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Department Mapping
                      _buildSection('विभाग मैपिंग', [
                        ...AppConstants.complaintCategories.map((cat) => _buildDepartmentMapping(cat.name, cat.department)).toList(),
                      ]).animate().fadeIn(delay: 400.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // SLA Settings
                      _buildSection('SLA सेटिंग्स (दिनों में)', [
                        _buildNumberTile('स्वीकृति SLA', 'शिकायत स्वीकार करने का समय', Icons.check_circle_outline_rounded, 1, 0, 7, (v) {}),
                        _buildNumberTile('प्रथम प्रतिक्रिया SLA', 'पहली प्रतिक्रिया का समय', Icons.reply_rounded, 3, 1, 14, (v) {}),
                        _buildNumberTile('समाधान SLA - सड़क', 'सड़क क्षति समाधान समय', Icons.construction_rounded, 7, 1, 30, (v) {}),
                        _buildNumberTile('समाधान SLA - स्ट्रीटलाइट', 'स्ट्रीटलाइट समाधान समय', Icons.lightbulb_rounded, 3, 1, 14, (v) {}),
                        _buildNumberTile('समाधान SLA - पानी', 'पानी समस्या समाधान समय', Icons.water_drop_rounded, 5, 1, 21, (v) {}),
                        _buildNumberTile('समाधान SLA - कचरा', 'कचरा संग्रह समाधान समय', Icons.delete_rounded, 2, 1, 7, (v) {}),
                      ]).animate().fadeIn(delay: 500.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Actions
                      _buildSection('कार्य', [
                        _buildActionTile(
                          'कैश साफ़ करें',
                          'सर्वर-साइड कैश और अस्थायी फ़ाइलें साफ़ करें',
                          Icons.cleaning_services_rounded,
                          AppTheme.warningOrange,
                          () => _clearCache(),
                        ),
                        _buildActionTile(
                          'डेटाबेस इंडेक्स पुनर्निर्माण करें',
                          'Firestore इंडेक्स का अनुकूलन और पुनर्निर्माण करें',
                          Icons.database_rounded,
                          AppTheme.infoBlue,
                          () => _rebuildIndexes(),
                        ),
                        _buildActionTile(
                          'नमूना डेटा जनरेट करें',
                          'परीक्षण के लिए डेमो शिकायतें और उपयोगकर्ता बनाएं',
                          Icons.science_rounded,
                          AppTheme.primaryOrange,
                          () => _generateSampleData(),
                        ),
                        _buildActionTile(
                          'सभी उपयोगकर्ताओं को सूचना भेजें',
                          'सभी सक्रिय उपयोगकर्ताओं को प्रसारण संदेश भेजें',
                          Icons.campaign_rounded,
                          AppTheme.successGreen,
                          () => _broadcastNotification(),
                        ),
                        _buildActionTile(
                          'सेटिंग्स निर्यात करें',
                          'वर्तमान कॉन्फ़िगरेशन को JSON के रूप में डाउनलोड करें',
                          Icons.download_rounded,
                          AppTheme.textSecondary,
                          () => _exportSettings(),
                        ),
                        _buildActionTile(
                          'सेटिंग्स आयात करें',
                          'JSON फ़ाइल से कॉन्फ़िगरेशन पुनर्स्थापित करें',
                          Icons.upload_rounded,
                          AppTheme.textSecondary,
                          () => _importSettings(),
                        ),
                      ]).animate().fadeIn(delay: 600.ms).slideY(begin: 0.2),

                      const SizedBox(height: 24),

                      // Save Button
                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton.icon(
                          onPressed: _saveSettings,
                          icon: Icon(Icons.save_rounded, size: 20),
                          label: Text('सेटिंग्स सहेजें', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                          style: ElevatedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            backgroundColor: AppTheme.primaryOrange,
                            foregroundColor: Colors.white,
                          ),
                        ),
                      ).animate().fadeIn(delay: 700.ms).slideY(begin: 0.2),

                      const SizedBox(height: 32),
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

  Widget _buildSection(String title, List<Widget> children) {
    return Container(
      decoration: BoxDecoration(
        color: AppTheme.surfaceWhite,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.dividerColor),
        boxShadow: AppTheme.cardShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
            child: Text(
              title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: AppTheme.primaryOrange,
                  ),
            ),
          ),
          ...children,
        ],
      ),
    );
  }

  Widget _buildSwitchTile(
    String title,
    String subtitle,
    IconData icon,
    bool value,
    ValueChanged<bool> onChanged,
  ) {
    return SwitchListTile(
      secondary: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          gradient: LinearGradient(colors: [AppTheme.primaryOrange.withOpacity(0.2), AppTheme.secondaryCream]),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(icon, color: AppTheme.primaryOrange, size: 20),
      ),
      title: Text(title, style: TextStyle(fontWeight: FontWeight.w500)),
      subtitle: Text(subtitle, style: TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
      value: value,
      onChanged: onChanged,
      activeColor: AppTheme.primaryOrange,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
    );
  }

  Widget _buildDropdownTile(
    String title,
    String subtitle,
    IconData icon,
    String value,
    List<String> options,
    ValueChanged<String?> onChanged,
  ) {
    return ListTile(
      leading: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          gradient: LinearGradient(colors: [AppTheme.primaryOrange.withOpacity(0.2), AppTheme.secondaryCream]),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(icon, color: AppTheme.primaryOrange, size: 20),
      ),
      title: Text(title, style: TextStyle(fontWeight: FontWeight.w500)),
      subtitle: Text(subtitle, style: TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
      trailing: SizedBox(
        width: 150,
        child: DropdownButtonFormField<String>(
          value: value,
          decoration: InputDecoration(
            isDense: true,
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
          ),
          items: options.map((o) => DropdownMenuItem(
            value: o,
            child: Text(AppConstants.supportedLanguages[o] ?? o),
          )).toList(),
          onChanged: onChanged,
        ),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
    );
  }

  Widget _buildNumberTile(
    String title,
    String subtitle,
    IconData icon,
    int value,
    int min,
    int max,
    ValueChanged<int> onChanged,
  ) {
    return ListTile(
      leading: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          gradient: LinearGradient(colors: [AppTheme.primaryOrange.withOpacity(0.2), AppTheme.secondaryCream]),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(icon, color: AppTheme.primaryOrange, size: 20),
      ),
      title: Text(title, style: TextStyle(fontWeight: FontWeight.w500)),
      subtitle: Text(subtitle, style: TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
      trailing: SizedBox(
        width: 100,
        child: TextFormField(
          initialValue: value.toString(),
          keyboardType: TextInputType.number,
          decoration: InputDecoration(
            isDense: true,
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
          ),
          onChanged: (v) => onChanged(int.tryParse(v) ?? value),
        ),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
    );
  }

  Widget _buildTextTile(
    String title,
    String subtitle,
    IconData icon,
    String value,
    ValueChanged<String> onChanged,
  ) {
    return ListTile(
      leading: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          gradient: LinearGradient(colors: [AppTheme.primaryOrange.withOpacity(0.2), AppTheme.secondaryCream]),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(icon, color: AppTheme.primaryOrange, size: 20),
      ),
      title: Text(title, style: TextStyle(fontWeight: FontWeight.w500)),
      subtitle: Text(subtitle, style: TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
      trailing: SizedBox(
        width: 200,
        child: TextFormField(
          initialValue: value,
          decoration: InputDecoration(
            isDense: true,
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
          ),
          onChanged: onChanged,
        ),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
    );
  }

  Widget _buildDepartmentMapping(String category, String defaultDept) {
    final controller = TextEditingController(text: defaultDept);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Row(
        children: [
          Container(
            width: 150,
            child: Text(category, style: TextStyle(fontWeight: FontWeight.w500, fontSize: 13)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: TextFormField(
              controller: controller,
              decoration: InputDecoration(
                isDense: true,
                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildActionTile(
    String title,
    String subtitle,
    IconData icon,
    Color color,
    VoidCallback onTap,
  ) {
    return ListTile(
      leading: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          gradient: LinearGradient(colors: [color.withOpacity(0.2), color.withOpacity(0.05)]),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(icon, color: color, size: 20),
      ),
      title: Text(title, style: TextStyle(fontWeight: FontWeight.w500)),
      subtitle: Text(subtitle, style: TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
      trailing: Icon(Icons.chevron_right_rounded, color: AppTheme.textHint),
      onTap: onTap,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
    );
  }

  void _saveSettings() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('सेटिंग्स सहेज दी गईं'), backgroundColor: AppTheme.successGreen),
    );
  }

  void _clearCache() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('कैश साफ़ किया जा रहा है...'), backgroundColor: AppTheme.infoBlue),
    );
  }

  void _rebuildIndexes() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('इंडेक्स पुनर्निर्माण शुरू...'), backgroundColor: AppTheme.infoBlue),
    );
  }

  void _generateSampleData() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('नमूना डेटा जनरेट हो रहा है...'), backgroundColor: AppTheme.primaryOrange),
    );
  }

  void _broadcastNotification() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('प्रसारण सूचना'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(decoration: InputDecoration(labelText: 'शीर्षक')),
            const SizedBox(height: 16),
            TextField(decoration: InputDecoration(labelText: 'संदेश'), maxLines: 3),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: Text('रद्द करें')),
          ElevatedButton(onPressed: () => Navigator.pop(context), child: Text('भेजें')),
        ],
      ),
    );
  }

  void _exportSettings() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('सेटिंग्स निर्यात की गईं'), backgroundColor: AppTheme.successGreen),
    );
  }

  void _importSettings() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('आयात सुविधा जल्द आ रही है'), backgroundColor: AppTheme.infoBlue),
    );
  }
}