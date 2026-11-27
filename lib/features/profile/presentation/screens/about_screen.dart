import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_theme.dart';

class AboutScreen extends ConsumerWidget {
  const AboutScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      backgroundColor: AppTheme.backgroundCream,
      appBar: AppBar(
        title: Text('ऐप के बारे में'.tr()),
        backgroundColor: AppTheme.surfaceWhite,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      body: SingleChildScrollView(
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            // App Logo
            Container(
              width: 120,
              height: 120,
              decoration: BoxDecoration(
                gradient: AppTheme.primaryGradient,
                borderRadius: BorderRadius.circular(30),
                boxShadow: AppTheme.elevatedShadow,
              ),
              child: Center(
                child: Icon(Icons.volume_up_rounded, color: Colors.white, size: 60),
              ),
            ).animate().scale(duration: 600.ms, curve: Curves.elasticOut).fadeIn(),

            const SizedBox(height: 24),

            // App Name & Tagline
            Text(
              'सुनो साथी'.tr(),
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: AppTheme.textPrimary,
                  ),
            ).animate().fadeIn(delay: 200.ms).slideY(begin: 0.2),

            const SizedBox(height: 8),

            Text(
              'आवाज़ से सरकारी सेवा'.tr(),
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    color: AppTheme.primaryOrange,
                    fontWeight: FontWeight.w600,
                  ),
            ).animate().fadeIn(delay: 300.ms).slideY(begin: 0.2),

            const SizedBox(height: 8),

            Text(
              '"आप बोलिए, सुनो साथी सुनेगा"'.tr(),
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                    color: AppTheme.textSecondary,
                    fontStyle: FontStyle.italic,
                  ),
              textAlign: TextAlign.center,
            ).animate().fadeIn(delay: 400.ms).slideY(begin: 0.2),

            const SizedBox(height: 24),

            // Version Info
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
              decoration: BoxDecoration(
                color: AppTheme.surfaceWhite,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppTheme.dividerColor),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.info_outline_rounded, color: AppTheme.primaryOrange, size: 20),
                  const SizedBox(width: 8),
                  Text(
                    'संस्करण ${AppConstants.appVersion} • Build ${AppConstants.buildNumber}',
                    style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textPrimary),
                  ),
                ],
              ),
            ).animate().fadeIn(delay: 500.ms).scale(),

            const SizedBox(height: 32),

            // Description
            Container(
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
                  Text(
                    'ऐप के बारे में'.tr(),
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppTheme.primaryOrange,
                        ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'सुनो साथी एक आवाज़-प्रथम नागरिक मंच है जो ग्रामीण और अर्ध-शहरी भारत के नागरिकों को '
                    'बुनियादी ढांचे की समस्याओं की रिपोर्ट करने में सक्षम बनाता है - बिना टाइप किए, '
                    'बिना सरकारी दफ्तरों के चक्कर लगाए।',
                    style: TextStyle(color: AppTheme.textSecondary, height: 1.6, fontSize: 15),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'मुख्य विशेषताएं:'.tr(),
                    style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textPrimary),
                  ),
                  const SizedBox(height: 8),
                  ...[
                    '🎤 5 भाषाओं/बोलियों में आवाज़ पहचान',
                    '📍 GPS + मैन्युअल स्थान चयन',
                    '📸 फ़ोटो सबूत के साथ शिकायत',
                    '📋 वास्तविक समय स्थिति ट्रैकिंग',
                    '🌐 ऑफ़लाइन मोड + स्वचालित सिंक',
                    '🔐 बायोमेट्रिक प्रमाणीकरण',
                    '🎨 बुजुर्ग-अनुकूल डिज़ाइन',
                    '📊 एडमिन के लिए पूर्ण विश्लेषण डैशबोर्ड',
                  ].map((feature) => Padding(
                        padding: const EdgeInsets.only(bottom: 6),
                        child: Text(feature, style: TextStyle(color: AppTheme.textSecondary, fontSize: 14)),
                      )),
                ],
              ),
            ).animate().fadeIn(delay: 600.ms).slideY(begin: 0.2),

            const SizedBox(height: 24),

            // Tech Stack
            Container(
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
                  Text(
                    'तकनीकी स्टैक'.tr(),
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppTheme.primaryOrange,
                        ),
                  ),
                  const SizedBox(height: 16),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _buildTechChip('Flutter 3.19+'),
                      _buildTechChip('Dart 3.3+'),
                      _buildTechChip('Riverpod'),
                      _buildTechChip('GoRouter'),
                      _buildTechChip('Firebase'),
                      _buildTechChip('Firestore'),
                      _buildTechChip('Cloud Functions'),
                      _buildTechChip('FCM'),
                      _buildTechChip('Crashlytics'),
                      _buildTechChip('fl_chart'),
                      _buildTechChip('easy_localization'),
                      _buildTechChip('flutter_animate'),
                      _buildTechChip('speech_to_text'),
                      _buildTechChip('flutter_tts'),
                      _buildTechChip('geolocator'),
                      _buildTechChip('local_auth'),
                      _buildTechChip('flutter_secure_storage'),
                    ],
                  ),
                ],
              ),
            ).animate().fadeIn(delay: 700.ms).slideY(begin: 0.2),

            const SizedBox(height: 24),

            // Credits
            Container(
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
                  Text(
                    'आभार और क्रेडिट'.tr(),
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppTheme.primaryOrange,
                        ),
                  ),
                  const SizedBox(height: 16),
                  _buildCreditItem('Flutter Team', 'Google', Icons.flutter_dash),
                  _buildCreditItem('Firebase', 'Google', Icons.cloud),
                  _buildCreditItem('Riverpod', 'Remi Rousselet', Icons.storage),
                  _buildCreditItem('fl_chart', 'imaNNeoFighT', Icons.bar_chart),
                  _buildCreditItem('easy_localization', 'aissat', Icons.translate),
                  _buildCreditItem('flutter_animate', 'gskinner', Icons.animation),
                  _buildCreditItem('Speech/ TTS', 'Google Cloud', Icons.mic),
                  _buildCreditItem('Maps', 'Google Maps Platform', Icons.map),
                  _buildCreditItem('Icons', 'Material Design', Icons.dashboard),
                  _buildCreditItem('Fonts', 'Google Fonts (Noto)', Icons.font_download),
                ],
              ),
            ).animate().fadeIn(delay: 800.ms).slideY(begin: 0.2),

            const SizedBox(height: 24),

            // Links
            Container(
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
                  Text(
                    'लिंक्स'.tr(),
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppTheme.primaryOrange,
                        ),
                  ),
                  const SizedBox(height: 16),
                  _buildLinkTile(
                    context,
                    Icons.language_rounded,
                    'वेबसाइट',
                    'https://sunosaathi.in',
                    () => _launchUrl('https://sunosaathi.in'),
                  ),
                  _buildLinkTile(
                    context,
                    Icons.privacy_tip_rounded,
                    'गोपनीयता नीति',
                    'https://sunosaathi.in/privacy',
                    () => _launchUrl('https://sunosaathi.in/privacy'),
                  ),
                  _buildLinkTile(
                    context,
                    Icons.description_rounded,
                    'नियम और शर्तें',
                    'https://sunosaathi.in/terms',
                    () => _launchUrl('https://sunosaathi.in/terms'),
                  ),
                  _buildLinkTile(
                    context,
                    Icons.email_rounded,
                    'संपर्क करें',
                    'support@sunosaathi.in',
                    () => _launchEmail('support@sunosaathi.in'),
                  ),
                  _buildLinkTile(
                    context,
                    Icons.phone_rounded,
                    'हेल्पलाइन',
                    '1800-123-4567',
                    () => _launchPhone('18001234567'),
                  ),
                ],
              ),
            ).animate().fadeIn(delay: 900.ms).slideY(begin: 0.2),

            const SizedBox(height: 24),

            // Legal Notice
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
                      'डेमो मोड: यह ऐप प्रदर्शन उद्देश्यों के लिए है। कोई भी शिकायत वास्तविक सरकारी प्रणालियों को नहीं भेजी जाती है।',
                      style: TextStyle(color: AppTheme.warningOrange, fontWeight: FontWeight.w500),
                    ),
                  ),
                ],
              ),
            ).animate().fadeIn(delay: 1000.ms).slideY(begin: 0.2),

            const SizedBox(height: 32),

            Text(
              '© ${DateTime.now().year} Suno Saathi. सर्वाधिकार सुरक्षित।',
              style: TextStyle(color: AppTheme.textHint, fontSize: 12),
            ).animate().fadeIn(delay: 1100.ms),

            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }

  Widget _buildTechChip(String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        gradient: LinearGradient(colors: [AppTheme.primaryOrange.withOpacity(0.15), AppTheme.secondaryCream]),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppTheme.primaryOrange.withOpacity(0.3)),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w600,
          color: AppTheme.primaryOrange,
        ),
      ),
    );
  }

  Widget _buildCreditItem(String name, String org, IconData icon) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        children: [
          Icon(icon, size: 20, color: AppTheme.primaryOrange),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name, style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                Text(org, style: TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLinkTile(
    BuildContext context,
    IconData icon,
    String title,
    String subtitle,
    VoidCallback onTap,
  ) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 10),
        child: Row(
          children: [
            Icon(icon, size: 22, color: AppTheme.primaryOrange),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: TextStyle(fontWeight: FontWeight.w600)),
                  Text(subtitle, style: TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
                ],
              ),
            ),
            Icon(Icons.open_in_new_rounded, size: 18, color: AppTheme.textHint),
          ],
        ),
      ),
    );
  }

  Future<void> _launchUrl(String url) async {
    final uri = Uri.parse(url);
    if (await canLaunchUrl(uri)) await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  Future<void> _launchEmail(String email) async {
    final uri = Uri.parse('mailto:$email');
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  Future<void> _launchPhone(String number) async {
    final uri = Uri.parse('tel:$number');
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }
}