import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/services/initialization_service.dart';
import '../../../../core/utils/logger.dart';
import 'settings_screen.dart';
import 'help_support_screen.dart';
import 'privacy_policy_screen.dart';
import 'terms_conditions_screen.dart';
import 'about_screen.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  String _userName = 'उपयोगकर्ता';
  String _userPhone = '';
  String _userId = '';
  String _currentLanguage = 'hi';
  bool _isDemoMode = true;

  @override
  void initState() {
    super.initState();
    _loadUserData();
  }

  Future<void> _loadUserData() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _userName = prefs.getString(AppConstants.keyUserName) ?? 'उपयोगकर्ता';
      _userPhone = prefs.getString(AppConstants.keyUserPhone) ?? '';
      _userId = prefs.getString(AppConstants.keyUserId) ?? 'DEMO_USER';
      _currentLanguage = prefs.getString(AppConstants.keyPreferredLanguage) ?? 'hi';
      _isDemoMode = prefs.getBool(AppConstants.keyDemoMode) ?? true;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppTheme.backgroundGradient),
        child: SafeArea(
          child: CustomScrollView(
            physics: const BouncingScrollPhysics(),
            slivers: [
              // Profile Header
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    children: [
                      // Avatar & Name
                      Container(
                        width: 100,
                        height: 100,
                        decoration: BoxDecoration(
                          gradient: AppTheme.primaryGradient,
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                              color: AppTheme.primaryOrange.withOpacity(0.3),
                              blurRadius: 20,
                              offset: const Offset(0, 8),
                            ),
                          ],
                        ),
                        child: Center(
                          child: Text(
                            _userName.isNotEmpty ? _userName[0].toUpperCase() : 'उ',
                            style: Theme.of(context).textTheme.displayMedium?.copyWith(
                              color: Colors.white,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ).animate().scale(duration: 600.ms, curve: Curves.elasticOut),

                      const SizedBox(height: 16),

                      Text(
                        _userName,
                        style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppTheme.textPrimary,
                        ),
                      ).animate().fadeIn(delay: 200.ms).slideY(begin: 0.2),

                      const SizedBox(height: 4),

                      if (_userPhone.isNotEmpty)
                        Text(
                          _userPhone,
                          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            color: AppTheme.textSecondary,
                          ),
                        ).animate().fadeIn(delay: 300.ms),

                      const SizedBox(height: 8),

                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                        decoration: BoxDecoration(
                          color: _isDemoMode
                              ? AppTheme.warningOrange.withOpacity(0.15)
                              : AppTheme.successGreen.withOpacity(0.15),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          _isDemoMode ? 'डेमो मोड' : 'लाइव मोड',
                          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: _isDemoMode ? AppTheme.warningOrange : AppTheme.successGreen,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ).animate().fadeIn(delay: 400.ms),

                      const SizedBox(height: 8),

                      Text(
                        'भाषा: ${AppConstants.languageNames[_currentLanguage] ?? 'Hindi'}',
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: AppTheme.textHint,
                        ),
                      ).animate().fadeIn(delay: 500.ms),
                    ],
                  ),
                ),
              ),

              // Menu Sections
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Column(
                    children: [
                      // Account Section
                      _MenuSection(
                        title: 'खाता',
                        children: [
                          _MenuItem(
                            icon: Icons.person_rounded,
                            iconColor: AppTheme.primaryOrange,
                            title: 'प्रोफाइल संपादित करें',
                            subtitle: 'नाम, फोन नंबर बदलें',
                            onTap: () => _showEditProfileDialog(),
                          ),
                          _MenuItem(
                            icon: Icons.language_rounded,
                            iconColor: AppTheme.infoBlue,
                            title: 'भाषा',
                            subtitle: AppConstants.languageNames[_currentLanguage] ?? 'Hindi',
                            onTap: () => context.push('/settings'),
                          ),
                          _MenuItem(
                            icon: Icons.security_rounded,
                            iconColor: AppTheme.successGreen,
                            title: 'गोपनीयता और सुरक्षा',
                            subtitle: 'डेटा, अनुमतियां, खाता हटाएं',
                            onTap: () => context.push('/privacy-policy'),
                          ),
                        ],
                      ).animate().fadeIn(delay: 200.ms).slideX(begin: -0.2),

                      const SizedBox(height: 16),

                      // App Settings
                      _MenuSection(
                        title: 'ऐप सेटिंग्स',
                        children: [
                          _MenuItem(
                            icon: Icons.notifications_rounded,
                            iconColor: AppTheme.warningOrange,
                            title: 'सूचनाएं',
                            subtitle: 'स्टेटस अपडेट, रिमाइंडर',
                            onTap: () => context.push('/settings'),
                          ),
                          _MenuItem(
                            icon: Icons.mic_rounded,
                            iconColor: AppTheme.primaryOrange,
                            title: 'आवाज़ सेटिंग्स',
                            subtitle: 'TTS गति, आवाज़, भाषा',
                            onTap: () => context.push('/settings'),
                          ),
                          _MenuItem(
                            icon: Icons.storage_rounded,
                            iconColor: AppTheme.infoBlue,
                            title: 'स्टोरेज और डेटा',
                            subtitle: 'कैश साफ़ करें, ऑफलाइन डेटा',
                            onTap: () => context.push('/settings'),
                          ),
                          _MenuItem(
                            icon: _isDemoMode ? Icons.science_rounded : Icons.cloud_done_rounded,
                            iconColor: _isDemoMode ? AppTheme.warningOrange : AppTheme.successGreen,
                            title: _isDemoMode ? 'लाइव मोड सक्षम करें' : 'डेमो मोड पर वापस जाएं',
                            subtitle: _isDemoMode ? 'वास्तविक Firebase से कनेक्ट करें' : 'ऑफलाइन डेमो मोड का उपयोग करें',
                            onTap: _toggleDemoMode,
                          ),
                        ],
                      ).animate().fadeIn(delay: 300.ms).slideX(begin: 0.2),

                      const SizedBox(height: 16),

                      // Help & Support
                      _MenuSection(
                        title: 'मदद और सहायता',
                        children: [
                          _MenuItem(
                            icon: Icons.help_rounded,
                            iconColor: AppTheme.infoBlue,
                            title: 'सहायता केंद्र',
                            subtitle: 'FAQ, गाइड, संपर्क करें',
                            onTap: () => context.push('/help-support'),
                          ),
                          _MenuItem(
                            icon: Icons.article_rounded,
                            iconColor: AppTheme.successGreen,
                            title: 'गोपनीयता नीति',
                            subtitle: 'डेटा उपयोग और अधिकार',
                            onTap: () => context.push('/privacy-policy'),
                          ),
                          _MenuItem(
                            icon: Icons.description_rounded,
                            iconColor: AppTheme.warningOrange,
                            title: 'सेवा की शर्तें',
                            subtitle: 'उपयोग की शर्तें',
                            onTap: () => context.push('/terms-conditions'),
                          ),
                          _MenuItem(
                            icon: Icons.info_rounded,
                            iconColor: AppTheme.primaryOrange,
                            title: 'ऐप के बारे में',
                            subtitle: 'संस्करण, लाइसेंस, टीम',
                            onTap: () => context.push('/about'),
                          ),
                        ],
                      ).animate().fadeIn(delay: 400.ms).slideX(begin: -0.2),

                      const SizedBox(height: 16),

                      // Danger Zone
                      _MenuSection(
                        title: 'खाता प्रबंधन',
                        isDanger: true,
                        children: [
                          _MenuItem(
                            icon: Icons.delete_forever_rounded,
                            iconColor: AppTheme.errorRed,
                            title: 'खाता हटाएं',
                            subtitle: 'सभी डेटा स्थायी रूप से हटा दें',
                            onTap: _showDeleteAccountDialog,
                            isDestructive: true,
                          ),
                          _MenuItem(
                            icon: Icons.logout_rounded,
                            iconColor: AppTheme.errorRed,
                            title: 'लॉग आउट',
                            subtitle: 'वर्तमान सत्र से बाहर निकलें',
                            onTap: _showLogoutDialog,
                            isDestructive: true,
                          ),
                        ],
                      ).animate().fadeIn(delay: 500.ms).slideX(begin: 0.2),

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

  void _showEditProfileDialog() {
    final nameController = TextEditingController(text: _userName);
    final phoneController = TextEditingController(text: _userPhone);

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Text('प्रोफाइल संपादित करें'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: nameController,
              decoration: InputDecoration(
                labelText: 'नाम',
                prefixIcon: Icon(Icons.person_rounded),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: phoneController,
              decoration: InputDecoration(
                labelText: 'फोन नंबर',
                prefixIcon: Icon(Icons.phone_rounded),
              ),
              keyboardType: TextInputType.phone,
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text('रद्द करें'),
          ),
          ElevatedButton(
            onPressed: () async {
              final prefs = await SharedPreferences.getInstance();
              await prefs.setString(AppConstants.keyUserName, nameController.text.trim());
              await prefs.setString(AppConstants.keyUserPhone, phoneController.text.trim());
              setState(() {
                _userName = nameController.text.trim();
                _userPhone = phoneController.text.trim();
              });
              if (mounted) {
                Navigator.pop(context);
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('प्रोफाइल अपडेट हो गया')),
                );
              }
            },
            child: Text('सेव करें'),
          ),
        ],
      ),
    );
  }

  Future<void> _toggleDemoMode() async {
    final prefs = await SharedPreferences.getInstance();
    final newMode = !_isDemoMode;
    await prefs.setBool(AppConstants.keyDemoMode, newMode);
    setState(() => _isDemoMode = newMode);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(newMode ? 'डेमो मोड सक्षम' : 'लाइव मोड सक्षम')),
    );
  }

  void _showDeleteAccountDialog() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Row(
          children: [
            Icon(Icons.warning_rounded, color: AppTheme.errorRed),
            const SizedBox(width: 8),
            Text('खाता हटाएं'),
          ],
        ),
        content: Text(
          'यह कार्रवाई आपके सभी डेटा को स्थायी रूप से हटा देगी:\n• प्रोफाइल जानकारी\n• शिकायत इतिहास\n• वार्तालाप सत्र\n\nयह पूर्ववत नहीं किया जा सकता। क्या आप निश्चित हैं?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text('रद्द करें'),
          ),
          ElevatedButton(
            onPressed: () async {
              await InitializationService.clearUserData();
              final prefs = await SharedPreferences.getInstance();
              await prefs.clear();
              if (mounted) {
                Navigator.pop(context);
                context.go('/onboarding');
              }
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.errorRed),
            child: Text('हटाएं'),
          ),
        ],
      ),
    );
  }

  void _showLogoutDialog() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Text('लॉग आउट करें'),
        content: Text('क्या आप वर्तमान सत्र से बाहर निकलना चाहते हैं?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text('रद्द करें'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(context);
              context.go('/onboarding');
            },
            child: Text('लॉग आउट'),
          ),
        ],
      ),
    );
  }
}

class _MenuSection extends StatelessWidget {
  final String title;
  final List<_MenuItem> children;
  final bool isDanger;

  const _MenuSection({
    required this.title,
    required this.children,
    this.isDanger = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppTheme.surfaceWhite,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isDanger ? AppTheme.errorRed.withOpacity(0.3) : AppTheme.dividerColor,
        ),
        boxShadow: AppTheme.cardShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                if (isDanger)
                  Icon(Icons.warning_rounded, color: AppTheme.errorRed, size: 18),
                if (isDanger) const SizedBox(width: 8),
                Text(
                  title,
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: isDanger ? AppTheme.errorRed : AppTheme.textPrimary,
                  ),
                ),
              ],
            ),
          ),
          ...children.asMap().entries.map((entry) {
            final index = entry.key;
            final item = entry.value;
            final isLast = index == children.length - 1;
            return Column(
              children: [
                item,
                if (!isLast)
                  Divider(
                    height: 1,
                    indent: 56,
                    endIndent: 16,
                    color: AppTheme.dividerColor,
                  ),
              ],
            );
          }),
        ],
      ),
    );
  }
}

class _MenuItem extends StatelessWidget {
  final IconData icon;
  final Color iconColor;
  final String title;
  final String subtitle;
  final VoidCallback onTap;
  final bool isDestructive;

  const _MenuItem({
    required this.icon,
    required this.iconColor,
    required this.title,
    required this.subtitle,
    required this.onTap,
    this.isDestructive = false,
  });

  @override
  Widget build(BuildContext context) {
    return ListTile(
      onTap: onTap,
      leading: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [iconColor.withOpacity(0.2), iconColor.withOpacity(0.05)],
          ),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(icon, color: iconColor, size: 22),
      ),
      title: Text(
        title,
        style: Theme.of(context).textTheme.titleSmall?.copyWith(
          fontWeight: FontWeight.w600,
          color: isDestructive ? AppTheme.errorRed : AppTheme.textPrimary,
        ),
      ),
      subtitle: Text(
        subtitle,
        style: Theme.of(context).textTheme.bodySmall?.copyWith(
          color: AppTheme.textSecondary,
        ),
      ),
      trailing: Icon(
        Icons.chevron_right_rounded,
        color: isDestructive ? AppTheme.errorRed : AppTheme.textHint,
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
    );
  }
}