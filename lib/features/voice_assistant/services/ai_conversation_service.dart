import 'package:uuid/uuid.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/utils/logger.dart';
import '../../models/complaint_draft.dart';
import '../../models/conversation_session.dart';
import '../../providers/voice_assistant_provider.dart';

class AIConversationService {
  final Uuid _uuid = Uuid();

  Future<AIResponse> processMessage(
    String userInput,
    String languageCode,
    ConversationSession session,
    ComplaintDraft? currentDraft,
  ) async {
    Logger.ai('Processing: $userInput (lang: $languageCode)');

    // Detect intent
    final intent = _detectIntent(userInput, languageCode);

    // Handle based on current state
    if (currentDraft == null) {
      return _handleInitialIntent(intent, userInput, languageCode);
    } else {
      return _handleDraftFlow(intent, userInput, languageCode, currentDraft, session);
    }
  }

  Intent _detectIntent(String input, String languageCode) {
    final lowerInput = input.toLowerCase().trim();

    // Check for complaint category keywords
    for (final category in AppConstants.complaintCategories) {
      for (final keyword in category.keywords) {
        if (lowerInput.contains(keyword.toLowerCase())) {
          return Intent.complaintCategory(category.id);
        }
      }
    }

    // Check for status check
    final statusKeywords = ['status', 'staus', 'stetas', 'स्थिति', 'स्टेटस', 'क्या हुआ', 'progress'];
    for (final kw in statusKeywords) {
      if (lowerInput.contains(kw.toLowerCase())) {
        return Intent.checkStatus;
      }
    }

    // Check for help
    final helpKeywords = ['help', 'madad', 'मदद', 'सहायता', 'कैसे', 'kaise'];
    for (final kw in helpKeywords) {
      if (lowerInput.contains(kw.toLowerCase())) {
        return Intent.help;
      }
    }

    // Check for greetings
    final greetingKeywords = ['namaste', 'नमस्ते', 'नमस्कार', 'प्रणाम', 'hello', 'hi', 'हाय'];
    for (final kw in greetingKeywords) {
      if (lowerInput.contains(kw.toLowerCase())) {
        return Intent.greeting;
      }
    }

    // Check for affirmative
    final yesKeywords = ['haan', 'हाँ', 'हां', 'yes', 'जी', 'जी हाँ', 'ठीक', 'thik', 'ok', 'okay', 'चलो'];
    for (final kw in yesKeywords) {
      if (lowerInput.contains(kw.toLowerCase())) {
        return Intent.affirmative;
      }
    }

    // Check for negative
    final noKeywords = ['nahi', 'नहीं', 'नाही', 'नहि', 'no', 'नो', 'ना'];
    for (final kw in noKeywords) {
      if (lowerInput.contains(kw.toLowerCase())) {
        return Intent.negative;
      }
    }

    // Check for location-like input
    if (_looksLikeLocation(lowerInput)) {
      return Intent.location;
    }

    // Default: treat as description/detail
    return Intent.description;
  }

  bool _looksLikeLocation(String input) {
    final locationIndicators = [
      'gaon', 'गाँव', 'गांव', 'village',
      'mohalla', 'मोहल्ला', 'मुहल्ला',
      'sector', 'सेक्टर',
      'colony', 'कॉलोनी',
      'road', 'रोड', 'सड़क',
      'chowk', 'चौक',
      'market', 'मार्केट', 'बाजार',
      'near', 'पास', 'पास में',
      'ke paas', 'के पास',
      'danapur', 'दनापुर',
      'patna', 'पटना',
    ];
    for (final ind in locationIndicators) {
      if (input.contains(ind)) return true;
    }
    return false;
  }

  AIResponse _handleInitialIntent(Intent intent, String input, String languageCode) {
    switch (intent) {
      case Intent.complaintCategory:
        return _startComplaintFlow(input, languageCode);

      case Intent.checkStatus:
        return AIResponse(
          text: _getLocalizedText(languageCode, {
            'hi': 'अपनी शिकायत देखने के लिए, कृपया "मेरी शिकायतें" पर जाएं।',
            'en': 'To check your complaints, please go to "My Complaints".',
            'bho': 'तोहर शिकायत देखे खातिर, "हमार शिकायत" पर जाईं।',
            'mai': 'अपन शिकायत देखब खातिर, "हमर शिकायत" पर जइत।',
            'hinglish': 'Apni complaint dekhne ke liye, "My Complaints" par jaiye.',
          }),
          action: 'show_complaints',
        );

      case Intent.help:
        return AIResponse(
          text: _getLocalizedText(languageCode, {
            'hi': 'मैं आपकी मदद कर सकता हूँ:\n• सड़क की समस्या (गड्ढे, टूटी सड़क)\n• स्ट्रीटलाइट खराब\n• पानी की समस्या (लीकेज, गंदा पानी)\n• कचरा नहीं उठ रहा\n\nबस बोलें: "मेरे एरिया में सड़क टूटी है"',
            'en': 'I can help with:\n• Road issues (potholes, broken roads)\n• Broken streetlights\n• Water problems (leakage, dirty water)\n• Garbage not collected\n\nJust say: "There is a pothole in my area"',
            'bho': 'हम मदद कर सकत बानी:\n• सड़क के समस्या\n• स्ट्रीटलाइट खराब\n• पानी के समस्या\n• कचरा ना उठत\n\nबस बोलीं: "हमार एरिया में सड़क टूटल बा"',
            'mai': 'हम सहयोग कर सकैत अछि:\n• सड़क के समस्या\n• स्ट्रीटलाइट खराब\n• पानी के समस्या\n• कचरा न उठैत\n\nबस बोलैत: "हमर एरिया में सड़क टूटल अछि"',
            'hinglish': 'Main madad kar sakta hoon:\n• Road issues\n• Streetlight problems\n• Water issues\n• Garbage collection\n\nBas boliye: "Mere area mein road tooti hai"',
          }),
          shouldListen: true,
        );

      case Intent.greeting:
        return AIResponse(
          text: _getLocalizedText(languageCode, {
            'hi': 'नमस्ते! बताइए, आज क्या समस्या है?',
            'en': 'Namaste! What problem can I help with today?',
            'bho': 'नमस्कार! आज का समस्या बा?',
            'mai': 'प्रणाम! आज के समस्या अछि?',
            'hinglish': 'Namaste! Aaj kya samasya hai?',
          }),
          shouldListen: true,
        );

      default:
        return AIResponse(
          text: _getLocalizedText(languageCode, {
            'hi': 'मैं समझ नहीं पाया। कृपया बताएं कि आपको किस चीज़ की शिकायत करनी है - सड़क, स्ट्रीटलाइट, पानी, या कचरा?',
            'en': 'I didn\'t understand. Please tell me what you want to complain about - road, streetlight, water, or garbage?',
            'bho': 'हम ना समझल। बतावा का शिकायत करब - सड़क, स्ट्रीटलाइट, पानी, कचरा?',
            'mai': 'हम ना समझल। बतैत के शिकायत करब - सड़क, स्ट्रीटलाइट, पानी, कचरा?',
            'hinglish': 'Main nahi samjha. Bataiye kya complaint karni hai - road, streetlight, water, ya garbage?',
          }),
          shouldListen: true,
        );
    }
  }

  AIResponse _startComplaintFlow(String input, String languageCode) {
    // Detect which category
    String categoryId = 'road_damage';
    for (final category in AppConstants.complaintCategories) {
      for (final keyword in category.keywords) {
        if (input.toLowerCase().contains(keyword.toLowerCase())) {
          categoryId = category.id;
          break;
        }
      }
    }

    final category = AppConstants.complaintCategories.firstWhere((c) => c.id == categoryId);
    final draft = ComplaintDraft(
      categoryId: categoryId,
      currentStep: ConversationStep.location,
    );

    return AIResponse(
      text: _getLocalizedText(languageCode, {
        'hi': 'जी, मैं आपकी मदद करता हूँ। कृपया अपने गाँव, मोहल्ला या एरिया का नाम बताइए।',
        'en': 'Sure, I\'ll help. Please tell me your village, area, or locality name.',
        'bho': 'जी, हम मदद करत बानी। कृपया तोहार गाँव, मुहल्ला या एरिया के नाम बताव।',
        'mai': 'जी, हम सहयोग करैत अछि। कृपया अपन गाँव, मुहल्ला या एरिया के नाम बतैत।',
        'hinglish': 'Ji, main madad karta hoon. Kripya apna gaon, mohalla ya area ka naam bataiye.',
      }),
      actionData: {'draft': draft},
      shouldListen: true,
    );
  }

  AIResponse _handleDraftFlow(
    Intent intent,
    String input,
    String languageCode,
    ComplaintDraft draft,
    ConversationSession session,
  ) {
    switch (draft.currentStep) {
      case ConversationStep.location:
        return _handleLocationStep(input, languageCode, draft);

      case ConversationStep.details:
        return _handleDetailsStep(input, languageCode, draft);

      case ConversationStep.photo:
        return _handlePhotoStep(input, languageCode, draft);

      case ConversationStep.review:
        return _handleReviewStep(input, languageCode, draft);

      case ConversationStep.confirmation:
        return _handleConfirmationStep(input, languageCode, draft);

      default:
        return _handleLocationStep(input, languageCode, draft);
    }
  }

  AIResponse _handleLocationStep(String input, String languageCode, ComplaintDraft draft) {
    final updatedDraft = draft.copyWith(
      locationName: input,
      currentStep: ConversationStep.details,
    );

    return AIResponse(
      text: _getLocalizedText(languageCode, {
        'hi': 'समस्या कहाँ है? थोड़ा और बताइए।',
        'en': 'Where exactly is the problem? Please tell me more.',
        'bho': 'समस्या कहाँ बा? थोड़ा आउर बताव।',
        'mai': 'समस्या कहाँ अछि? थोड़ा आउर बतैत।',
        'hinglish': 'Samasya kahan hai? Thoda aur bataiye.',
      }),
      actionData: {'draft': updatedDraft},
      shouldListen: true,
    );
  }

  AIResponse _handleDetailsStep(String input, String languageCode, ComplaintDraft draft) {
    final updatedDraft = draft.copyWith(
      description: input,
      currentStep: ConversationStep.photo,
    );

    return AIResponse(
      text: _getLocalizedText(languageCode, {
        'hi': 'क्या आप इस समस्या की फोटो भी देना चाहेंगे?',
        'en': 'Would you like to add a photo of this problem?',
        'bho': 'का रउवा ई समस्या के फोटो देब चाहत बानी?',
        'mai': 'का अपन ई समस्या के फोटो दैत चाहैत?',
        'hinglish': 'Kya aap is samasya ki photo bhi dena chahenge?',
      }),
      actionData: {'draft': updatedDraft},
      shouldListen: true,
    );
  }

  AIResponse _handlePhotoStep(String input, String languageCode, ComplaintDraft draft) {
    final intent = _detectIntent(input, languageCode);

    if (intent == Intent.negative) {
      // Skip photo, go to review
      return _showReview(draft.copyWith(currentStep: ConversationStep.review), languageCode);
    } else if (intent == Intent.affirmative) {
      return AIResponse(
        text: _getLocalizedText(languageCode, {
          'hi': 'कृपया फोटो खींचें या गैलरी से चुनें।',
          'en': 'Please take a photo or select from gallery.',
          'bho': 'कृपया फोटो खींचीं या गैलरी से चुनीं।',
          'mai': 'कृपया फोटो खींचैत या गैलरी से चुनैत।',
          'hinglish': 'Kripya photo kheenchen ya gallery se chunein.',
        }),
        action: 'navigate_photo',
        actionData: {'draft': draft},
        shouldListen: false,
      );
    } else {
      // Treat as description addition
      return _handleDetailsStep(input, languageCode, draft);
    }
  }

  AIResponse _handleReviewStep(String input, String languageCode, ComplaintDraft draft) {
    final intent = _detectIntent(input, languageCode);

    if (intent == Intent.affirmative) {
      return _showConfirmation(draft.copyWith(currentStep: ConversationStep.confirmation), languageCode);
    } else if (intent == Intent.negative) {
      return AIResponse(
        text: _getLocalizedText(languageCode, {
          'hi': 'क्या बदलना चाहेंगे? स्थान, विवरण, या फोटो?',
          'en': 'What would you like to change? Location, details, or photo?',
          'bho': 'का बदलत चाहत बानी? स्थान, विवरण, या फोटो?',
          'mai': 'के बदलैत चाहैत? स्थान, विवरण, या फोटो?',
          'hinglish': 'Kya badalna chahenge? Location, details, ya photo?',
        }),
        actionData: {'draft': draft.copyWith(currentStep: ConversationStep.details)},
        shouldListen: true,
      );
    }

    return _showReview(draft, languageCode);
  }

  AIResponse _handleConfirmationStep(String input, String languageCode, ComplaintDraft draft) {
    final intent = _detectIntent(input, languageCode);

    if (intent == Intent.affirmative) {
      // Submit complaint
      return _submitComplaint(draft, languageCode);
    } else if (intent == Intent.negative) {
      return AIResponse(
        text: _getLocalizedText(languageCode, {
          'hi': 'ठीक है, शिकायत रद्द कर दी गई। नई शिकायत के लिए फिर से बोलें।',
          'en': 'Okay, complaint cancelled. Speak again for a new complaint.',
          'bho': 'ठीक बा, शिकायत रद्द भइल। नया शिकायत खातिर फिर से बोलीं।',
          'mai': 'ठीक अछि, शिकायत रद्द भएल। नय शिकायत खातिर फिर से बोलैत।',
          'hinglish': 'Theek hai, complaint cancel ho gayi. Nayi complaint ke liye phir se boliye.',
        }),
        actionData: {'draft': null}, // Clear draft
        shouldListen: true,
      );
    }

    return _showConfirmation(draft, languageCode);
  }

  AIResponse _showReview(ComplaintDraft draft, String languageCode) {
    final category = AppConstants.complaintCategories.firstWhere((c) => c.id == draft.categoryId);

    return AIResponse(
      text: _getLocalizedText(languageCode, {
        'hi': 'आपकी शिकायत ${category.nameHi} के बारे में है। स्थान: ${draft.locationName}। विवरण: ${draft.description}। क्या सब सही है?',
        'en': 'Your complaint is about ${category.name}. Location: ${draft.locationName}. Details: ${draft.description}. Is everything correct?',
        'bho': 'रउर शिकायत ${category.nameBho} के बारे में बा। स्थान: ${draft.locationName}। विवरण: ${draft.description}। सब सही बा?',
        'mai': 'अपन शिकायत ${category.nameMai} के बारे में अछि। स्थान: ${draft.locationName}। विवरण: ${draft.description}। सब सही अछि?',
        'hinglish': 'Aapki complaint ${category.name} ke baare mein hai. Location: ${draft.locationName}. Details: ${draft.description}. Kya sab sahi hai?',
      }),
      actionData: {'draft': draft},
      shouldListen: true,
    );
  }

  AIResponse _showConfirmation(ComplaintDraft draft, String languageCode) {
    return AIResponse(
      text: _getLocalizedText(languageCode, {
        'hi': 'क्या आप इस शिकायत को सबमिट करना चाहते हैं?',
        'en': 'Do you want to submit this complaint?',
        'bho': 'का रउवा ई शिकायत सबमिट करत चाहत बानी?',
        'mai': 'का अपन ई शिकायत सबमिट करैत चाहैत?',
        'hinglish': 'Kya aap is complaint ko submit karna chahte hain?',
      }),
      actionData: {'draft': draft},
      shouldListen: true,
    );
  }

  AIResponse _submitComplaint(ComplaintDraft draft, String languageCode) {
    // In demo mode, generate a fake complaint ID
    final complaintId = 'SS-2026-${DateTime.now().millisecondsSinceEpoch.toString().substring(8)}';

    return AIResponse(
      text: _getLocalizedText(languageCode, {
        'hi': 'धन्यवाद! आपकी डेमो शिकायत सफलतापूर्वक दर्ज हो गई है। आपका शिकायत नंबर $complaintId है। यह एक डेमो है - वास्तविक सरकारी विभाग को नहीं भेजा गया।',
        'en': 'Thank you! Your demo complaint has been registered successfully. Your complaint number is $complaintId. This is a demo - not sent to real government department.',
        'bho': 'धन्यवाद! रउर डेमो शिकायत दर्ज भइल। रउर शिकायत नंबर $complaintId बा। ई डेमो बा - असली सरकारी विभाग ना भेजल गइल।',
        'mai': 'धन्यवाद! अपन डेमो शिकायत दर्ज भएल। अपन शिकायत नंबर $complaintId अछि। ई डेमो अछि - असल सरकारी विभाग न भेजल गेल।',
        'hinglish': 'Dhanyavaad! Aapki demo complaint register ho gayi. Aapka complaint number $complaintId hai. Ye demo hai - real sarkari department nahi bheja gaya.',
      }),
      action: 'navigate_confirmation',
      actionData: {
        'complaintId': complaintId,
        'draft': null,
      },
      shouldListen: false,
    );
  }

  String _getLocalizedText(String languageCode, Map<String, String> texts) {
    return texts[languageCode] ?? texts['hi'] ?? texts['en'] ?? '';
  }
}

enum Intent {
  complaintCategory,
  checkStatus,
  help,
  greeting,
  affirmative,
  negative,
  location,
  description,
  unknown,
}

extension IntentExtension on Intent {
  String? categoryId;

  Intent complaintCategory(String id) => Intent.complaintCategory;
}