import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:easy_localization/easy_localization.dart';
import 'package:local_auth/local_auth.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/logger.dart';
import '../../../auth/presentation/screens/biometric_auth.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  bool _demoMode = false;
  bool _voiceEnabled = true;
  bool _notificationsEnabled = true;
  bool _biometricEnabled = false;
  String _selectedLanguage = 'hi';
  String _voiceGender = 'female';
  double _voiceSpeed = 1.0;
  double _voicePitch = 1.0;

  @override
  void initState() {
    super.initState();
    _loadSettings();
  }

  Future<void> _loadSettings() async {
    // Load from SharedPreferences in real app
    final biometricAvailable = await BiometricAuth.isAvailable();
    setState(() {
      _biometricEnabled = biometricAvailable;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.backgroundCream,
      appBar: AppBar(
        title: Text('सेटिंग्स'.tr()),
        backgroundColor: AppTheme.surfaceWhite,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      body: ListView(
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.all(16),
        children: [
          _buildSection('भाषा और आवाज़'.tr(), [
            _buildLanguageSelector(),
            const SizedBox(height: 16),
            _buildVoiceSettings(),
          ]).animate().fadeIn().slideY(begin: 0.2),

          const SizedBox(height: 24),

          _buildSection('सूचनाएँ'.tr(), [
            _buildSwitchTile(
              'पुश सूचनाएँ'.tr(),
              'शिकायत अपडेट और घोषणाएँ प्राप्त करें'.tr(),
              Icons.notifications_rounded,
              _notificationsEnabled,
              (v) => setState(() => _notificationsEnabled = v),
            ),
            _buildSwitchTile(
              'ईमेल सूचनाएँ'.tr(),
              'महत्वपूर्ण अपडेट ईमेल पर प्राप्त करें'.tr(),
              Icons.email_rounded,
              true,
              (v) {},
            ),
            _buildSwitchTile(
              'SMS सूचनाएँ'.tr(),
              'महत्वपूर्ण अलर्ट SMS से प्राप्त करें'.tr(),
              Icons.sms_rounded,
              false,
              (v) {},
            ),
          ]).animate().fadeIn(delay: 100.ms).slideY(begin: 0.2),

          const SizedBox(height: 24),

          _buildSection('डेटा और स्टोरेज'.tr(), [
            _buildActionTile(
              'कैश साफ़ करें'.tr(),
              'अस्थायी फ़ाइलें हटाकर जगह खाली करें'.tr(),
              Icons.cleaning_services_rounded,
              AppTheme.warningOrange,
              () => _clearCache(),
            ),
            _buildActionTile(
              'डेटा निर्यात करें'.tr(),
              'अपनी शिकायतों और डेटा की कॉपी डाउनलोड करें'.tr(),
              Icons.download_rounded,
              AppTheme.infoBlue,
              () => _exportData(),
            ),
            _buildActionTile(
              'ऑफ़लाइन डेटा प्रबंधित करें'.tr(),
              'कतारबद्ध शिकायतें देखें और सिंक करें'.tr(),
              Icons.cloud_off_rounded,
              AppTheme.primaryOrange,
              () => _manageOfflineData(),
            ),
          ]).animate().fadeIn(delay: 200.ms).slideY(begin: 0.2),

          const SizedBox(height: 24),

          _buildSection('सुरक्षा और गोपनीयता'.tr(), [
            _buildSwitchTile(
              'बायोमेट्रिक लॉगिन'.tr(),
              'फिंगरप्रिंट या फेस आईडी से त्वरित पहुंच'.tr(),
              Icons.fingerprint_rounded,
              _biometricEnabled,
              (v) => _toggleBiometric(v),
            ),
            _buildActionTile(
              'पासवर्ड बदलें'.tr(),
              'अपना लॉगिन पासवर्ड अपडेट करें'.tr(),
              Icons.lock_rounded,
              AppTheme.primaryOrange,
              () => _changePassword(),
            ),
            _buildActionTile(
              'दो-कारक प्रमाणीकरण'.tr(),
              'अतिरिक्त सुरक्षा के लिए 2FA सक्षम करें'.tr(),
              Icons.security_rounded,
              AppTheme.infoBlue,
              () => _setup2FA(),
            ),
            _buildActionTile(
              'गोपनीयता नीति'.tr(),
              'डेटा उपयोग और गोपनीयता के बारे में पढ़ें'.tr(),
              Icons.privacy_tip_rounded,
              AppTheme.textSecondary,
              () => _openPrivacyPolicy(),
            ),
          ]).animate().fadeIn(delay: 300.ms).slideY(begin: 0.2),

          const SizedBox(height: 24),

          _buildSection('ऐप सेटिंग्स'.tr(), [
            _buildSwitchTile(
              'डेमो मोड'.tr(),
              'वास्तविक सबमिशन के बिना सभी सुविधाएँ आज़माएं'.tr(),
              Icons.science_rounded,
              _demoMode,
              (v) => _toggleDemoMode(v),
            ),
            _buildSwitchTile(
              'स्वचालित अपडेट'.tr(),
              'नए संस्करण स्वचालित रूप से डाउनलोड करें'.tr(),
              Icons.system_update_rounded,
              true,
              (v) {},
            ),
            _buildSwitchTile(
              'एनालिटिक्स साझा करें'.tr(),
              'ऐप सुधार के लिए अनाम उपयोग डेटा साझा करें'.tr(),
              Icons.analytics_rounded,
              true,
              (v) {},
            ),
            _buildActionTile(
              'ऐप संस्करण'.tr(),
              'v${AppConstants.appVersion} (Build ${AppConstants.buildNumber})'.tr(),
              Icons.info_rounded,
              AppTheme.textHint,
              () {},
            ),
          ]).animate().fadeIn(delay: 400.ms).slideY(begin: 0.2),

          const SizedBox(height: 24),

          _buildSection('खाता'.tr(), [
            _buildActionTile(
              'खाता हटाएं'.tr(),
              'स्थायी रूप से अपना खाता और सभी डेटा हटाएं'.tr(),
              Icons.delete_forever_rounded,
              AppTheme.errorRed,
              () => _deleteAccount(),
            ),
          ]).animate().fadeIn(delay: 500.ms).slideY(begin: 0.2),

          const SizedBox(height: 32),

          if (_demoMode)
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppTheme.warningOrange.withOpacity(0.1),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppTheme.warningOrange.withOpacity(0.3)),
              ),
              child: Row(
                children: [
                  Icon(Icons.warning_amber_rounded, color: AppTheme.warningOrange, size: 24),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'डेमो मोड सक्रिय: कोई भी शिकायत वास्तविक सरकारी प्रणाली में नहीं भेजी जाएगी'.tr(),
                      style: TextStyle(color: AppTheme.warningOrange, fontWeight: FontWeight.w500),
                    ),
                  ),
                ],
              ),
            ).animate().fadeIn(delay: 600.ms).slideY(begin: 0.2),

          const SizedBox(height: 24),
        ],
      ),
    );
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

  Widget _buildLanguageSelector() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'ऐप भाषा'.tr(),
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: AppTheme.textSecondary),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: AppConstants.supportedLanguages.entries.map((entry) {
            final code = entry.key;
            final name = entry.value;
            final isSelected = _selectedLanguage == code;
            return FilterChip(
              label: Text(name),
              selected: isSelected,
              onSelected: (v) => setState(() => _selectedLanguage = code),
              selectedColor: AppTheme.primaryOrange.withOpacity(0.2),
              checkmarkColor: AppTheme.primaryOrange,
              labelStyle: TextStyle(
                color: isSelected ? AppTheme.primaryOrange : AppTheme.textPrimary,
                fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
              ),
              side: BorderSide(color: isSelected ? AppTheme.primaryOrange : AppTheme.dividerColor),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildVoiceSettings() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: _buildDropdownTile(
                'आवाज़ प्रकार'.tr(),
                'पुरुष या महिला आवाज़ चुनें'.tr(),
                Icons.person_rounded,
                _voiceGender,
                ['female', 'male'],
                (v) => setState(() => _voiceGender = v!),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _buildDropdownTile(
                'गति'.tr(),
                'बोलने की गति समायोजित करें'.tr(),
                Icons.speed_rounded,
                _voiceSpeed.toString(),
                ['0.8', '1.0', '1.2', '1.5'],
                (v) => setState(() => _voiceSpeed = double.parse(v!)),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        _buildSliderTile(
          'पिच'.tr(),
          'आवाज़ की पिच समायोजित करें'.tr(),
          Icons.tune_rounded,
          _voicePitch,
          0.5,
          2.0,
          (v) => setState(() => _voicePitch = v),
        ),
      ],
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
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.secondaryCream,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.dividerColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 20, color: AppTheme.primaryOrange),
              const SizedBox(width: 8),
              Text(title, style: TextStyle(fontWeight: FontWeight.w600)),
            ],
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            value: value,
            decoration: InputDecoration(
              isDense: true,
              contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
            ),
            items: options.map((o) => DropdownMenuItem(value: o, child: Text(o))).toList(),
            onChanged: onChanged,
          ),
        ],
      ),
    );
  }

  Widget _buildSliderTile(
    String title,
    String subtitle,
    IconData icon,
    double value,
    double min,
    double max,
    ValueChanged<double> onChanged,
  ) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.secondaryCream,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.dividerColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 20, color: AppTheme.primaryOrange),
              const SizedBox(width: 8),
              Text(title, style: TextStyle(fontWeight: FontWeight.w600)),
              const Spacer(),
              Text(value.toStringAsFixed(1), style: TextStyle(color: AppTheme.primaryOrange, fontWeight: FontWeight.w600)),
            ],
          ),
          const SizedBox(height: 8),
          Slider(
            value: value,
            min: min,
            max: max,
            divisions: ((max - min) * 10).toInt(),
            activeColor: AppTheme.primaryOrange,
            onChanged: onChanged,
          ),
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

  void _clearCache() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('कैश साफ़ कर दिया गया'.tr()), backgroundColor: AppTheme.successGreen),
    );
  }

  void _exportData() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('डेटा निर्यात शुरू हो गया'.tr()), backgroundColor: AppTheme.infoBlue),
    );
  }

  void _manageOfflineData() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('ऑफ़लाइन डेटा प्रबंधित करें'.tr()), backgroundColor: AppTheme.primaryOrange),
    );
  }

  void _toggleBiometric(bool enabled) async {
    if (enabled) {
      final authenticated = await BiometricAuth.authenticate(reason: 'बायोमेट्रिक सक्षम करने के लिए प्रमाणित करें');
      if (authenticated) {
        setState(() => _biometricEnabled = true);
      }
    } else {
      setState(() => _biometricEnabled = false);
    }
  }

  void _changePassword() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('पासवर्ड बदलें सुविधा जल्द आ रही है'.tr()), backgroundColor: AppTheme.primaryOrange),
    );
  }

  void _setup2FA() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('2FA सेटअप जल्द आ रहा है'.tr()), backgroundColor: AppTheme.infoBlue),
    );
  }

  void _openPrivacyPolicy() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('गोपनीयता नीति खोल रहा हूँ...'.tr()), backgroundColor: AppTheme.primaryOrange),
    );
  }

  void _toggleDemoMode(bool enabled) {
    setState(() => _demoMode = enabled);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(enabled ? 'डेमो मोड सक्षम'.tr() : 'डेमो मोड अक्षम'.tr()),
        backgroundColor: enabled ? AppTheme.warningOrange : AppTheme.successGreen,
      ),
    );
  }

  void _deleteAccount() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('खाता हटाएं'.tr()),
        content: Text('क्या आप वाकई अपना खाता स्थायी रूप से हटाना चाहते हैं? यह क्रिया पूर्ववत नहीं की जा सकती।'.tr()),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: Text('रद्द करें'.tr())),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('खाता हटाने की प्रक्रिया शुरू'.tr()), backgroundColor: AppTheme.errorRed),
              );
            },
            child: Text('हटाएं'.tr(), style: TextStyle(color: AppTheme.errorRed)),
          ),
        ],
      ),
    );
  }
}