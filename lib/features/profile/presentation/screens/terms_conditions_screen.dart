import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../../../core/theme/app_theme.dart';

class TermsConditionsScreen extends ConsumerWidget {
  const TermsConditionsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      backgroundColor: AppTheme.backgroundCream,
      appBar: AppBar(
        title: Text('नियम और शर्तें'.tr()),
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
                  Icon(Icons.description_rounded, color: Colors.white, size: 32),
                  const SizedBox(height: 12),
                  Text(
                    'नियम और शर्तें'.tr(),
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'सुनो साथी ऐप का उपयोग करने से पहले कृपया पढ़ें'.tr(),
                    style: TextStyle(color: Colors.white.withOpacity(0.8)),
                  ),
                ],
              ),
            ).animate().fadeIn().slideY(begin: -0.2),

            const SizedBox(height: 24),

            _buildSection(
              '1. स्वीकृति'.tr(),
              [
                'इस ऐप को डाउनलोड या उपयोग करके, आप इन शर्तों से बाध्य होने के लिए सहमत होते हैं।',
                'यदि आप सहमत नहीं हैं, तो कृपया ऐप का उपयोग न करें।',
                'हम किसी भी समय इन शर्तों को संशोधित कर सकते हैं; निरंतर उपयोग स्वीकृति माना जाता है।',
              ],
            ).animate().fadeIn(delay: 100.ms).slideX(begin: -0.2),

            _buildSection(
              '2. सेवा विवरण'.tr(),
              [
                'सुनो साथी एक नागरिक शिकायत मंच है जो बुनियादी ढांचे के मुद्दों की रिपोर्टिंग की सुविधा देता है।',
                'हम सरकारी एजेंसी नहीं हैं; हम नागरिकों और अधिकारियों के बीच एक पुल हैं।',
                'सेवा "जैसी है" प्रदान की जाती है बिना किसी प्रकार की वारंटी के।',
                'डेमो मोड: डिफ़ॉल्ट रूप से, शिकायतें वास्तविक सरकारी प्रणालियों को नहीं भेजी जाती हैं।',
              ],
            ).animate().fadeIn(delay: 200.ms).slideX(begin: -0.2),

            _buildSection(
              '3. उपयोगकर्ता जिम्मेदारियाँ'.tr(),
              [
                'सटीक और सच्ची जानकारी प्रदान करें।',
                'ऐप का उपयोग अवैध, उत्पीड़न, या हानिकारक उद्देश्यों के लिए न करें।',
                'अपने खाते की गोपनीयता बनाए रखें।',
                'किसी भी अनधिकृत पहुंच की तुरंत रिपोर्ट करें।',
                'लागू कानूनों और विनियमों का पालन करें।',
              ],
            ).animate().fadeIn(delay: 300.ms).slideX(begin: -0.2),

            _buildSection(
              '4. सामग्री और आचरण'.tr(),
              [
                'आप सबमिट की गई सामग्री के लिए पूरी तरह जिम्मेदार हैं।',
                'कोई अभद्र भाषा, हिंसा, अवैध गतिविधि, या स्पैम नहीं।',
                'दूसरों के बौद्धिक संपदा अधिकारों का सम्मान करें।',
                'हम उल्लंघन करने वाली सामग्री को हटाने का अधिकार सुरक्षित रखते हैं।',
              ],
            ).animate().fadeIn(delay: 400.ms).slideX(begin: -0.2),

            _buildSection(
              '5. बौद्धिक संपदा'.tr(),
              [
                'ऐप कोड, डिज़ाइन, और सामग्री © Suno Saathi सर्वाधिकार सुरक्षित।',
                'आपके द्वारा सबमिट की गई शिकायतें आपकी संपत्ति रहती हैं।',
                'सबमिट करके, आप हमें शिकायत संसाधित करने का लाइसेंस देते हैं।',
                'ट्रेडमार्क: "Suno Saathi" और लोगो पंजीकृत ट्रेडमार्क हैं।',
              ],
            ).animate().fadeIn(delay: 500.ms).slideX(begin: -0.2),

            _buildSection(
              '6. गोपनीयता'.tr(),
              [
                'आपका डेटा हमारी गोपनीयता नीति के अनुसार संभाला जाता है।',
                'ऐप का उपयोग करके, आप डेटा संग्रह और प्रसंस्करण के लिए सहमति देते हैं।',
                'आप गोपनीयता नीति में वर्णित अपने अधिकारों का प्रयोग कर सकते हैं।',
              ],
            ).animate().fadeIn(delay: 600.ms).slideX(begin: -0.2),

            _buildSection(
              '7. दायित्व की सीमा'.tr(),
              [
                'हम सेवा रुकावट, डेटा हानि, या अप्रत्यक्ष क्षति के लिए उत्तरदायी नहीं हैं।',
                'अधिकतम दायित्व: भुगतान की गई राशि (यदि कोई हो) या ₹1,000 तक सीमित।',
                'हम तीसरे पक्ष के कार्यों (सरकारी प्रतिक्रिया समय, आदि) के लिए उत्तरदायी नहीं हैं।',
              ],
            ).animate().fadeIn(delay: 700.ms).slideX(begin: -0.2),

            _buildSection(
              '8. क्षतिपूर्ति'.tr(),
              [
                'आप हमें आपके उल्लंघन से उत्पन्न दावों से क्षतिपूर्ति करने के लिए सहमत हैं।',
                'इसमें कानूनी शुल्क और लागत शामिल हैं।',
              ],
            ).animate().fadeIn(delay: 800.ms).slideX(begin: -0.2),

            _buildSection(
              '9. समाप्ति'.tr(),
              [
                'हम किसी भी कारण से पहुंच को निलंबित या समाप्त कर सकते हैं।',
                'आप किसी भी समय ऐप को अनइंस्टॉल करके उपयोग बंद कर सकते हैं।',
                'समाप्ति पर, आपके अधिकार समाप्त हो जाते हैं, लेकिन दायित्व बने रहते हैं।',
              ],
            ).animate().fadeIn(delay: 900.ms).slideX(begin: -0.2),

            _buildSection(
              '10. शासी कानून और विवाद समाधान'.tr(),
              [
                'ये शर्तें भारतीय कानून द्वारा शासित हैं।',
                'विवादों का समाधान पटना, बिहार के न्यायालयों में होगा।',
                'मध्यस्थता को प्राथमिकता दी जाती है; मध्यस्थता और सुलह अधिनियम, 1996 लागू होता है।',
              ],
            ).animate().fadeIn(delay: 1000.ms).slideX(begin: -0.2),

            _buildSection(
              '11. सामान्य'.tr(),
              [
                'पूर्ण अनुबंध: ये शर्तें पक्षों के बीच संपूर्ण अनुबंध हैं।',
                'पृथक्करण: यदि कोई प्रावधान अमान्य है, तो शेष प्रभावी रहते हैं।',
                'छूट नहीं: किसी अधिकार को लागू करने में विफलता छूट नहीं है।',
                'असाइनमेंट: हम आपकी सहमति के बिना अपने अधिकारों को असाइन कर सकते हैं।',
              ],
            ).animate().fadeIn(delay: 1100.ms).slideX(begin: -0.2),

            _buildSection(
              '12. संपर्क जानकारी'.tr(),
              [
                'कंपनी: Suno Saathi Technologies Pvt Ltd',
                'ईमेल: legal@sunosaathi.in',
                'फोन: 1800-123-4567',
                'पता: पटना, बिहार, भारत',
              ],
            ).animate().fadeIn(delay: 1200.ms).slideX(begin: -0.2),

            const SizedBox(height: 32),

            Container(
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
                      'महत्वपूर्ण: डेमो मोड में, कोई भी शिकायत वास्तविक सरकारी अधिकारियों को नहीं भेजी जाती है। यह ऐप केवल प्रदर्शन और परीक्षण उद्देश्यों के लिए है।',
                      style: TextStyle(color: AppTheme.warningOrange, fontWeight: FontWeight.w500),
                    ),
                  ),
                ],
              ),
            ).animate().fadeIn(delay: 1300.ms).slideY(begin: 0.2),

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