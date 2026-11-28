import type {
  ComplaintCategory,
  ComplaintConversationData,
  ConversationStepId,
  Language,
  VoiceMessage,
} from './voiceTypes';

const GREETINGS: Record<Language, string> = {
  hi: 'नमस्ते! सुनो साथी में आपका स्वागत है। आपको क्या समस्या है?',
  en: 'Namaste! Welcome to Suno Saathi. What civic problem are you facing?',
  hinglish: 'Namaste! Suno Saathi mein aapka swagat hai. Aapko kya samasya hai?',
  bhojpuri: 'नमस्ते! सुनो साथी में रउरा स्वागत बा। रउरा के का समस्या बा?',
  maithili: 'नमस्ते! सुनो साथी में अहांक स्वागत अछि। अहां के का समस्या अछि?',
};

const CATEGORY_CLARIFY_PROMPTS: Record<Language, string> = {
  hi: 'कृपया बताएं कि समस्या किस श्रेणी की है: सड़क खराबी, स्ट्रीट लाइट, पानी की समस्या, या कचरा/सफाई?',
  en: 'Please tell me which category fits best: road damage, streetlight, water supply, or garbage/sanitation?',
  hinglish: 'Kripya batayein ki samasya kis category ki hai: road damage, streetlight, pani ki samasya, ya kachra/safai?',
  bhojpuri: 'कृपया बताईं कि समस्या कवन श्रेणी के बा: सड़क खराबी, स्ट्रीट लाइट, पानी के समस्या, या कचरा/सफाई?',
  maithili: 'कृपया बतबौं कि समस्या कोन श्रेणी के अछि: सड़क खराबी, स्ट्रीट लाइट, पानी के समस्या, या कचरा/सफाई?',
};

const CATEGORY_FOLLOWUP: Record<Language, Record<ComplaintCategory, string>> = {
  hi: {
    road_damage: 'समझ गया। क्या सड़क में बड़े गड्ढे हैं या पूरी सड़क खराब है?',
    streetlight: 'समझ गया। क्या स्ट्रीट लाइट पूरी तरह बंद है या झिलमिला रही है?',
    water_supply: 'समझ गया। क्या पानी बिल्कुल नहीं आ रहा, गंदा आ रहा है, या प्रेशर कम है?',
    garbage: 'समझ गया। क्या कचरा कई दिनों से नहीं उठा या नाली बंद है?',
  },
  en: {
    road_damage: 'Understood. Are there large potholes or is the entire road damaged?',
    streetlight: 'Understood. Is the streetlight completely off or flickering?',
    water_supply: 'Understood. Is there no water supply, dirty water, or low pressure?',
    garbage: 'Understood. Has garbage not been collected for days or is a drain blocked?',
  },
  hinglish: {
    road_damage: 'Samajh gaya. Kya sadak mein bade gaddhe hain ya poori sadak kharab hai?',
    streetlight: 'Samajh gaya. Kya light poori tarah band hai ya jhilmila rahi hai?',
    water_supply: 'Samajh gaya. Kya pani bilkul nahi aa raha, ganda aa raha hai, ya pressure kam hai?',
    garbage: 'Samajh gaya. Kya kachra kai dino se nahi utha ya naali band hai?',
  },
  bhojpuri: {
    road_damage: 'समझ गइनी। का सड़क में बड़ गड्ढा बा या पूरा सड़क खराब बा?',
    streetlight: 'समझ गइनी। का लाइट पूरा बंद बा या झिलमिलात बा?',
    water_supply: 'समझ गइनी। का पानी बिलकुल ना आवत बा, गंदा आवत बा, या प्रेशर कम बा?',
    garbage: 'समझ गइनी। का कचरा कई दिन से ना उठल बा या नाली बंद बा?',
  },
  maithili: {
    road_damage: 'बुझि गेलहुं। का सड़क में पैघ गड्ढा अछि या पूरा सड़क खराब अछि?',
    streetlight: 'बुझि गेलहुं। का लाइट पूरा बंद अछि या झिलमिला रहल अछि?',
    water_supply: 'बुझि गेलहुं। का पानी बिलकुल नै आबि रहल अछि, गंदा अछि, या प्रेशर कम अछि?',
    garbage: 'बुझि गेलहुं। का कचरा बहुत दिन सँ नै उठल अछि या नाली बंद अछि?',
  },
};

const LOCATION_PROMPTS: Record<Language, string> = {
  hi: 'कृपया अपनी लोकेशन बताएं या नीचे "लोकेशन शेयर करें" बटन दबाएं।',
  en: 'Please tell me your location or tap the Share Location button below.',
  hinglish: 'Kripya apni location batayein ya neeche Location Share button dabayein.',
  bhojpuri: 'कृपया अपन लोकेशन बताईं या नीचे लोकेशन शेयर बटन दबाईं।',
  maithili: 'कृपया अपन लोकेशन बतबौं या नीचाँ लोकेशन शेयर बटन दबाउ।',
};

const PHOTO_PROMPTS: Record<Language, string> = {
  hi: 'बहुत अच्छा। क्या आप इस समस्या की फोटो भी जोड़ना चाहेंगे? (हाँ / नहीं)',
  en: 'Great. Would you like to attach a photo of this problem? (Yes / No)',
  hinglish: 'Bahut achha. Kya aap is samasya ki photo bhi jodna chahenge? (Haan / Nahi)',
  bhojpuri: 'बहुते अच्छा। का रउरा ई समस्या के फोटो भी जोड़ल चाहत बानी? (हाँ / ना)',
  maithili: 'बहुत नीक। का अहां ई समस्या के फोटो सेहो जोड़ए चाहैत छी? (हँ / नै)',
};

const SUMMARY_PROMPTS: Record<Language, string> = {
  hi: 'अब मैं आपकी शिकायत का सारांश दिखा रहा हूँ। कृपया विवरण जांचें और Confirm करें।',
  en: 'Now I am showing your complaint summary below. Please review and confirm to submit.',
  hinglish: 'Ab main aapki complaint ka summary dikha raha hoon. Kripya confirm karein.',
  bhojpuri: 'अब हम रउरा शिकायत के सारांश देखावत बानी। कृपया जांच के पुष्टि करीं।',
  maithili: 'आब हम अहांक शिकायत के सारांश देखा रहल छी। कृपया पुष्टि करौं।',
};

export const CONFIRMATION_PROMPTS: Record<Language, string> = {
  hi: 'धन्यवाद! आपकी शिकायत सफलतापूर्वक दर्ज हो गई है। आपकी शिकायत आईडी है: ',
  en: 'Thank you! Your complaint has been successfully registered. Your complaint ID is: ',
  hinglish: 'Dhanyavaad! Aapki complaint successfully register ho gayi hai. Aapki complaint ID hai: ',
  bhojpuri: 'धन्यवाद! रउरा शिकायत सफलतापूर्वक दर्ज हो गइल बा। रउरा शिकायत आईडी बा: ',
  maithili: 'धन्यवाद! अहांक शिकायत सफलतापूर्वक दर्ज भऽ गेल अछि। अहांक शिकायत आईडी अछि: ',
};

const CANCEL_PROMPTS: Record<Language, string> = {
  hi: 'शिकायत रद्द कर दी गई है। नई शिकायत शुरू करने के लिए रीसेट दबाएं।',
  en: 'Complaint cancelled. Press reset whenever you want to start a new report.',
  hinglish: 'Complaint cancel kar di gayi hai. Nayi complaint ke liye reset dabayein.',
  bhojpuri: 'शिकायत रद्द कइल गइल बा। नया शिकायत खातिर रीसेट दबाईं।',
  maithili: 'शिकायत रद्द कएल गेल अछि। नव शिकायत लेल रीसेट दबाउ।',
};

const CATEGORY_KEYWORDS: Record<ComplaintCategory, string[]> = {
  road_damage: [
    'सड़क', 'गड्ढा', 'गड्ढे', 'टूटी सड़क', 'टूटी हुई', 'गढ़वा', 'पैघ गड्ढा', 'खराब सड़क', 'रास्ता',
    'sadak', 'gaddhe', 'gaddha', 'tooti', 'kharab road', 'road damage', 'pothole', 'potholes', 'pot hole', 'road broken', 'broken road', 'damaged road', 'repair road', 'road', 'highway', 'footpath', 'pavement', 'rasta',
  ],
  streetlight: [
    'लाइट', 'स्ट्रीट लाइट', 'स्ट्रीट', 'बत्ती', 'अंधेरा', 'अँधेरा', 'खंभा', 'झिलमिला', 'बल्ब', 'बिजली',
    'light', 'streetlight', 'street light', 'batti', 'andhera', 'jhilmila', 'lamp', 'dark', 'darkness', 'flicker', 'bulb', 'electricity', 'power', 'pole', 'bijli', 'no light',
  ],
  water_supply: [
    'पानी', 'पाणी', 'सप्लाई', 'गंदा पानी', 'प्रेशर', 'लीक', 'पाइप', 'नल', 'टंकी', 'पेयजल',
    'pani', 'paani', 'water', 'supply', 'ganda pani', 'pressure', 'leak', 'leakage', 'tap', 'pipe', 'pipeline', 'tanki', 'drinking water', 'no water',
  ],
  garbage: [
    'कचरा', 'गंदगी', 'सफाई', 'नाली', 'कूड़ा', 'डस्टबिन', 'बदबू', 'मच्छर', 'सीवर',
    'kachra', 'gandagi', 'safai', 'naali', 'nali', 'nala', 'kuda', 'garbage', 'trash', 'waste', 'rubbish', 'drain', 'drainage', 'sewer', 'sewage', 'gutter', 'sanitation', 'dustbin', 'dirty', 'sweeping', 'cleaning',
  ],
};

function isComplaintIntent(input: string): boolean {
  const n = input.toLowerCase().trim();
  return [
    'complain',
    'complaint',
    'register',
    'lodge',
    'report',
    'shikayat',
    'समस्या',
    'शिकायत',
    'problem',
    'issue',
  ].some((kw) => n.includes(kw));
}

const COMPLAINT_INTENT_PROMPTS: Record<Language, string> = {
  hi: 'जी बिल्कुल, मैं आपकी शिकायत दर्ज करने के लिए तैयार हूँ। कृपया बताएं कि समस्या किस श्रेणी की है: सड़क खराबी, स्ट्रीट लाइट, पानी की समस्या, या कचरा/सफाई?',
  en: 'I understand you want to register a complaint. Please tell me what issue you are facing: road damage, streetlight, water supply, or garbage/sanitation?',
  hinglish: 'Ji bilkul, main aapki complaint register karne ke liye ready hoon. Kripya batayein samasya kis category ki hai: road damage, streetlight, pani ki samasya, ya kachra/safai?',
  bhojpuri: 'जी बिल्कुल, हम रउरा शिकायत दर्ज करे खातिर तैयार बानी। कृपया बताईं कि समस्या कवन श्रेणी के बा: सड़क खराबी, स्ट्रीट लाइट, पानी, या कचरा/सफाई?',
  maithili: 'जी बिल्कुल, हम अहांक शिकायत दर्ज करबाक लेल तैयार छी। कृपया बतबौं कि समस्या कोन श्रेणी के अछि: सड़क खराबी, स्ट्रीट लाइट, पानी, या कचरा/सफाई?',
};

export function detectCategoryFromText(input: string): ComplaintCategory | undefined {
  const normalized = input.toLowerCase().trim();
  if (!normalized) return undefined;

  let bestCategory: ComplaintCategory | undefined;
  let bestScore = 0;

  for (const category of Object.keys(CATEGORY_KEYWORDS) as ComplaintCategory[]) {
    const words = CATEGORY_KEYWORDS[category];
    const score = words.reduce(
      (count, kw) => (normalized.includes(kw.toLowerCase()) ? count + 1 : count),
      0
    );
    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
    }
  }
  return bestCategory;
}

export function isAffirmative(input: string): boolean {
  const n = input.toLowerCase().trim();
  return ['haan', 'han', 'ha', 'yes', 'yeah', 'ok', 'okay', 'confirm', 'submit', 'हाँ', 'हां', 'हँ', 'जी', 'ठीक'].some(
    (w) => n === w || n.includes(w)
  );
}

export function isNegative(input: string): boolean {
  const n = input.toLowerCase().trim();
  return ['nahi', 'nahin', 'na', 'no', 'skip', 'cancel', 'नहीं', 'ना', 'नै', 'रद्द'].some(
    (w) => n === w || n.includes(w)
  );
}

export class VoiceConversationController {
  private step: ConversationStepId = 'problem_description';
  private data: ComplaintConversationData = {
    preferredLanguage: 'en',
    confirmed: false,
  };
  private messages: VoiceMessage[] = [];
  private onUpdate: (
    step: ConversationStepId,
    messages: VoiceMessage[],
    data: ComplaintConversationData,
    latestAssistantText?: string
  ) => void;
  private onReadyToSubmit: (data: ComplaintConversationData) => void;

  constructor(callbacks: {
    onUpdate: (
      step: ConversationStepId,
      messages: VoiceMessage[],
      data: ComplaintConversationData,
      latestAssistantText?: string
    ) => void;
    onReadyToSubmit: (data: ComplaintConversationData) => void;
  }) {
    this.onUpdate = callbacks.onUpdate;
    this.onReadyToSubmit = callbacks.onReadyToSubmit;
  }

  start(language: Language, userName?: string): void {
    this.step = 'problem_description';
    this.data = {
      preferredLanguage: language,
      confirmed: false,
    };
    this.messages = [];
    const firstName = userName?.trim().split(/\s+/)[0] || '';
    const prompt = firstName
      ? language === 'hi'
        ? `नमस्ते ${firstName}! मैं सुनो साथी हूँ, आपका नागरिक शिकायत सहायक। माइक तैयार है — कृपया बताएं कि आपको क्या समस्या है?`
        : language === 'hinglish'
          ? `Namaste ${firstName}! Main Suno Saathi hoon, aapka civic assistant. Mic ready hai — kripya batayein aapko kya samasya hai?`
          : `Namaste ${firstName}! Welcome to Suno Saathi, your civic grievance assistant. My microphone is ready — please tell me what issue you are facing.`
      : GREETINGS[language];
    this.pushAssistant(prompt);
    this.emit(prompt);
  }

  setLanguage(language: Language): void {
    this.data.preferredLanguage = language;
  }

  cancel(): void {
    this.step = 'cancelled';
    const prompt = CANCEL_PROMPTS[this.data.preferredLanguage];
    this.pushAssistant(prompt);
    this.emit(prompt);
  }

  setCategoryExplicit(category: ComplaintCategory): void {
    this.data.category = category;
    if (!this.data.description) {
      this.data.description = category.replace('_', ' ');
    }
    this.step = 'category_followup';
    const prompt = CATEGORY_FOLLOWUP[this.data.preferredLanguage][category];
    this.pushAssistant(prompt);
    this.emit(prompt);
  }

  setLocationFromGPS(locationText: string, latitude: number, longitude: number): void {
    this.data.locationText = locationText;
    this.data.latitude = latitude;
    this.data.longitude = longitude;
    this.pushUser(locationText);
    this.step = 'photo';
    const prompt = PHOTO_PROMPTS[this.data.preferredLanguage];
    this.pushAssistant(prompt);
    this.emit(prompt);
  }

  attachPhoto(file: File, previewUrl: string): void {
    this.data.photoFile = file;
    this.data.photoPreview = previewUrl;
    this.pushUser(`📷 Photo attached: ${file.name}`);
    this.step = 'summary';
    const prompt = SUMMARY_PROMPTS[this.data.preferredLanguage];
    this.pushAssistant(prompt);
    this.emit(prompt);
  }

  skipPhoto(): void {
    this.data.photoFile = undefined;
    this.data.photoPreview = undefined;
    this.pushUser('No photo');
    this.step = 'summary';
    const prompt = SUMMARY_PROMPTS[this.data.preferredLanguage];
    this.pushAssistant(prompt);
    this.emit(prompt);
  }

  editDetails(): void {
    this.step = 'problem_description';
    const prompt = GREETINGS[this.data.preferredLanguage];
    this.pushAssistant(prompt);
    this.emit(prompt);
  }

  confirmSummary(): void {
    this.data.confirmed = true;
    this.onReadyToSubmit({ ...this.data });
  }

  completeWithComplaintId(complaintId: string): void {
    this.data.complaintId = complaintId;
    this.step = 'completed';
    const prompt = `${CONFIRMATION_PROMPTS[this.data.preferredLanguage]}${complaintId}`;
    const followUp =
      'Thank you for helping. Knowing us, it will be fixed soon. The assistant will see the thing, the problem, and the assistant will solve it.';
    this.pushAssistant(prompt);
    this.pushAssistant(followUp);
    this.emit(`${prompt} ${followUp}`);
  }

  recordCustomTurn(userText: string, assistantText: string): void {
    if (userText.trim()) this.pushUser(userText.trim());
    if (assistantText.trim()) this.pushAssistant(assistantText.trim());
    this.emit(assistantText.trim() || undefined);
  }

  processInput(
    rawInput: string,
    aiOverride?: {
      detectedLanguage?: Language;
      category?: ComplaintCategory | null;
      locationHint?: string | null;
      reply?: string;
    }
  ): { needsPhotoPicker?: boolean } {
    const input = rawInput.trim();
    if (!input) return {};

    this.pushUser(input);
    if (aiOverride?.detectedLanguage) {
      this.data.preferredLanguage = aiOverride.detectedLanguage;
    }
    const lang = this.data.preferredLanguage;

    switch (this.step) {
      case 'problem_description': {
        this.data.description = input;
        const detected = aiOverride?.category || detectCategoryFromText(input);
        if (detected) {
          this.data.category = detected;
          this.step = 'category_followup';
          const prompt = aiOverride?.reply || CATEGORY_FOLLOWUP[lang][detected];
          this.pushAssistant(prompt);
          this.emit(prompt);
        } else {
          this.step = 'category_clarification';
          const prompt =
            aiOverride?.reply ||
            (isComplaintIntent(input)
              ? COMPLAINT_INTENT_PROMPTS[lang]
              : CATEGORY_CLARIFY_PROMPTS[lang]);
          this.pushAssistant(prompt);
          this.emit(prompt);
        }
        return {};
      }

      case 'category_clarification': {
        const detected = aiOverride?.category || detectCategoryFromText(input);
        if (detected) {
          this.data.category = detected;
          this.data.description = this.data.description
            ? `${this.data.description}. ${input}`
            : input;
          this.step = 'category_followup';
          const prompt = aiOverride?.reply || CATEGORY_FOLLOWUP[lang][detected];
          this.pushAssistant(prompt);
          this.emit(prompt);
        } else {
          const prompt = aiOverride?.reply || CATEGORY_CLARIFY_PROMPTS[lang];
          this.pushAssistant(prompt);
          this.emit(prompt);
        }
        return {};
      }

      case 'category_followup': {
        this.data.description = this.data.description
          ? `${this.data.description}. ${input}`
          : input;
        this.step = 'location';
        const prompt = aiOverride?.reply || LOCATION_PROMPTS[lang];
        this.pushAssistant(prompt);
        this.emit(prompt);
        return {};
      }

      case 'location': {
        this.data.locationText = aiOverride?.locationHint || input;
        this.step = 'photo';
        const prompt = PHOTO_PROMPTS[lang];
        this.pushAssistant(prompt);
        this.emit(prompt);
        return {};
      }

      case 'photo': {
        if (isAffirmative(input)) {
          const msg =
            lang === 'hi'
              ? 'कृपया नीचे "फोटो चुनें" बटन से फोटो अपलोड करें, या बिना फोटो आगे बढ़ें।'
              : 'Please select a photo using the Upload Photo button below, or tap Skip Photo.';
          this.pushAssistant(msg);
          this.emit(msg);
          return { needsPhotoPicker: true };
        }
        this.step = 'summary';
        const prompt = SUMMARY_PROMPTS[lang];
        this.pushAssistant(prompt);
        this.emit(prompt);
        return {};
      }

      case 'summary': {
        if (isAffirmative(input)) {
          this.confirmSummary();
        } else if (isNegative(input)) {
          this.cancel();
        } else {
          const prompt = SUMMARY_PROMPTS[lang];
          this.pushAssistant(prompt);
          this.emit(prompt);
        }
        return {};
      }

      default:
        return {};
    }
  }

  private pushAssistant(content: string) {
    this.messages.push({
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      role: 'assistant',
      content,
      timestamp: new Date(),
    });
  }

  private pushUser(content: string) {
    this.messages.push({
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      role: 'user',
      content,
      timestamp: new Date(),
    });
  }

  private emit(latestAssistantText?: string) {
    this.onUpdate(this.step, [...this.messages], { ...this.data }, latestAssistantText);
  }
}
