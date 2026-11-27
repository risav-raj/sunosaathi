import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/theme/app_theme.dart';

class PrivacyPolicyScreen extends ConsumerWidget {
  const PrivacyPolicyScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      backgroundColor: AppTheme.backgroundCream,
      appBar: AppBar(
        title: Text('गोपनीयता नीति'.tr()),
        backgroundColor: AppTheme.surfaceWhite,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      body: SingleChildScrollView(
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                gradient: AppTheme.primaryGradient,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.privacy_tip_rounded, color: Colors.white, size: 32),
                  const SizedBox(height: 12),
                  Text(
                    'गोपनीयता नीति'.tr(),
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'अंतिम अद्यतन: ${DateTime.now().year}'.tr(),
                    style: TextStyle(color: Colors.white.withOpacity(0.8)),
                  ),
                ],
              ),
            ).animate().fadeIn().slideY(begin: -0.2),

            const SizedBox(height: 24),

            _buildSection(
              '1. हम कौन सा डेटा एकत्र करते हैं'.tr(),
              [
                'व्यक्तिगत जानकारी: नाम, ईमेल, फोन नंबर (वैकल्पिक)',
                'आवाज़ डेटा: शिकायत दर्ज करने के लिए ऑडियो रिकॉर्डिंग',
                'स्थान डेटा: GPS निर्देशांक (केवल अनुमति के साथ)',
                'फ़ोटो: शिकायत के सबूत के रूप में अपलोड की गई छवियाँ',
                'उपयोग डेटा: ऐप इंटरैक्शन, क्रैश लॉग, प्रदर्शन मेट्रिक्स',
                'डिवाइस जानकारी: मॉडल, OS संस्करण, ऐप संस्करण',
              ],
            ).animate().fadeIn(delay: 100.ms).slideX(begin: -0.2),

            _buildSection(
              '2. हम आपके डेटा का उपयोग कैसे करते हैं'.tr(),
              [
                'शिकायतों को संसाधित करना और संबंधित विभागों को भेजना',
                'आवाज़ पहचान और TTS सेवाओं में सुधार करना',
                'व्यक्तिगत उपयोगकर्ता अनुभव प्रदान करना',
                'सुरक्षा और धोखाधड़ी रोकथाम',
                'ऐप प्रदर्शन और स्थिरता की निगरानी',
                'कानूनी दायित्वों का पालन करना',
              ],
            ).animate().fadeIn(delay: 200.ms).slideX(begin: -0.2),

            _buildSection(
              '3. डेटा साझाकरण'.tr(),
              [
                'सरकारी विभाग: केवल शिकायत समाधान के लिए आवश्यक डेटा',
                'क्लाउड प्रदाता: Firebase (Google) - डेटा संग्रहण और प्रसंस्करण',
                'तृतीय-पक्ष API: Google Speech-to-Text, Text-to-Speech, Maps',
                'कानूनी आवश्यकता: कानून द्वारा आवश्यक होने पर',
                'हम विज्ञापन के लिए व्यक्तिगत डेटा नहीं बेचते',
              ],
            ).animate().fadeIn(delay: 300.ms).slideX(begin: -0.2),

            _buildSection(
              '4. डेटा सुरक्षा'.tr(),
              [
                'एन्क्रिप्शन: ट्रांजिट (TLS 1.3) और रेस्ट (AES-256) में',
                'प्रमाणीकरण: Firebase Auth + बायोमेट्रिक विकल्प',
                'अधिकृत पहुंच: केवल अधिकृत कर्मचारी शिकायत डेटा देख सकते हैं',
                'नियमित सुरक्षा ऑडिट और पेनेट्रेशन टेस्टिंग',
                'डेटा प्रतिधारण: हल की गई शिकायतें 2 वर्ष बाद अनाम की जाती हैं',
              ],
            ).animate().fadeIn(delay: 400.ms).slideX(begin: -0.2),

            _buildSection(
              '5. आपके अधिकार'.tr(),
              [
                'अपने डेटा तक पहुंच और पोर्टेबिलिटी का अनुरोध करें',
                'अशुद्ध डेटा का सुधार अनुरोध करें',
                'डेटा हटाने का अनुरोध करें (कानूनी बाधाओं के अधीन)',
                'प्रसंस्करण पर प्रतिबंध या आपत्ति करें',
                'सहमति वापस लें (ऐप कार्यक्षमता प्रभावित हो सकती है)',
                'डेटा संरक्षण प्राधिकरण से शिकायत करें',
              ],
            ).animate().fadeIn(delay: 500.ms).slideX(begin: -0.2),

            _buildSection(
              '6. कुकीज़ और ट्रैकिंग'.tr(),
              [
                'आवश्यक कुकीज़: सत्र प्रबंधन, सुरक्षा',
                'विश्लेषण कुकीज़: अनाम उपयोग आंकड़े (Firebase Analytics)',
                'क्रैश रिपोर्टिंग: Firebase Crashlytics',
                'तृतीय-पक्ष ट्रैकिंग कुकीज़ नहीं',
              ],
            ).animate().fadeIn(delay: 600.ms).slideX(begin: -0.2),

            _buildSection(
              '7. बच्चों की गोपनीयता'.tr(),
              [
                'ऐप 13 वर्ष से कम उम्र के बच्चों के लिए नहीं है',
                'हम जानबूझकर बच्चों का व्यक्तिगत डेटा एकत्र नहीं करते',
                'माता-पिता हमसे संपर्क कर सकते हैं यदि उन्हें लगता है कि डेटा एकत्र किया गया',
              ],
            ).animate().fadeIn(delay: 700.ms).slideX(begin: -0.2),

            _buildSection(
              '8. अंतर्राष्ट्रीय स्थानांतरण'.tr(),
              [
                'डेटा Firebase सर्वर पर संग्रहीत किया जा सकता है (भारत, सिंगापुर, यूएस)',
                'मानक संविदात्मक खंडों के तहत स्थानांतरण',
                'भारतीय डेटा स्थानीयकरण आवश्यकताओं का अनुपालन',
              ],
            ).animate().fadeIn(delay: 800.ms).slideX(begin: -0.2),

            _buildSection(
              '9. इस नीति में परिवर्तन'.tr(),
              [
                'हम समय-समय पर इस नीति को अद्यतन कर सकते हैं',
                'महत्वपूर्ण परिवर्तनों की सूचना ऐप में दी जाएगी',
                'निरंतर उपयोग स्वीकृति माना जाता है',
              ],
            ).animate().fadeIn(delay: 900.ms).slideX(begin: -0.2),

            _buildSection(
              '10. संपर्क करें'.tr(),
              [
                'डेटा संरक्षण अधिकारी: dpo@sunosaathi.in',
                'सामान्य पूछताछ: privacy@sunosaathi.in',
                'फोन: 1800-123-4567',
                'पता: Suno Saathi, पटना, बिहार, भारत',
              ],
            ).animate().fadeIn(delay: 1000.ms).slideX(begin: -0.2),

            const SizedBox(height: 32),

            Center(
              child: Text(
                'संस्करण ${DateTime.now().year}.1.0',
                style: TextStyle(color: AppTheme.textHint, fontSize: 12),
              ),
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }

  Widget _buildSection(String title, List<String> items) {
    return Container(
      margin: const EdgeInsets.only(bottom: 20),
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
            title,
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: AppTheme.primaryOrange,
                ),
          ),
          const SizedBox(height: 12),
          ...items.map((item) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 6,
                      height: 6,
                      margin: const EdgeInsets.only(top: 6),
                      decoration: BoxDecoration(
                        color: AppTheme.primaryOrange,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        item,
                        style: TextStyle(color: AppTheme.textSecondary, height: 1.5),
                      ),
                    ),
                  ],
                ),
              )),
        ],
      ),
    );
  }
}