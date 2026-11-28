import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { Language } from '../types';
import { predictLanguageFromText } from '../voice/languageDetector';

export const SUPPORTED_LANGUAGES: {
  code: Language;
  name: string;
  nativeName: string;
  flag: string;
  speechNote: string;
}[] = [
    { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', speechNote: 'hi-IN' },
    { code: 'en', name: 'English', nativeName: 'English', flag: '🇮🇳', speechNote: 'en-IN' },
    { code: 'hinglish', name: 'Hinglish', nativeName: 'हिंग्लिश', flag: '🇮🇳', speechNote: 'hi-IN / en-IN' },
    { code: 'bhojpuri', name: 'Bhojpuri', nativeName: 'भोजपुरी', flag: '🇮🇳', speechNote: 'hi-IN fallback if native unavailable' },
    { code: 'maithili', name: 'Maithili', nativeName: 'मैथिली', flag: '🇮🇳', speechNote: 'hi-IN fallback if native unavailable' },
  ];

interface LanguageContextType {
  currentLanguage: Language;
  autoDetect: boolean;
  predictedReason: string;
  setLanguage: (lang: Language) => void;
  setAutoDetect: (enabled: boolean) => void;
  predictLanguage: (text?: string) => Language;
  applyDetectedLanguage: (lang: Language, reason?: string) => void;
  supportedLanguages: typeof SUPPORTED_LANGUAGES;
  t: (key: string, params?: Record<string, string>) => string;
}

const enBase: Record<string, string> = {
  appName: 'Suno Saathi',
  tagline: 'Awaaz Se Sarkari Seva',
  home: 'Home',
  welcome: 'Welcome',
  welcomeBack: 'Welcome back,',
  citizen: 'Citizen',
  login: 'Login',
  register: 'Register',
  logout: 'Logout',
  dashboard: 'Dashboard',
  adminDashboard: 'Admin Dashboard',
  adminDashboardSubtitle: 'Review citizen complaints, update statuses, and maintain audit history',
  dashboardSubtitle: 'Manage your civic complaints or report a new problem by voice',
  newComplaint: 'Apni Samasya Batayein',
  newFormComplaint: 'Form Complaint',
  newComplaintSubtitle: 'Submit your civic issue step by step',
  trackComplaint: 'Complaint Track Karein',
  trackComplaintSubtitle: 'Enter your Complaint ID (e.g., SS-2026-000001) to view status timeline',
  trackComplaintDesc: 'Check real-time progress with your Complaint ID',
  myComplaints: 'My Complaints',
  myComplaintsDesc: 'View all complaints submitted from your account',
  profile: 'Profile',
  language: 'Language',
  preferredLanguage: 'Preferred Language',
  voiceAssistant: 'Voice Saathi',
  voiceAssistantSubtitle: 'Speak naturally in your language — no complex forms required',
  voiceComplaint: 'Report by Voice',
  voiceComplaintDesc: 'Speak your complaint and let Suno Saathi fill it for you',
  startListening: 'Tap to Speak',
  stopListening: 'Stop Listening',
  listening: 'Listening...',
  speaking: 'Speaking...',
  speakNow: 'Speak Now',
  voiceMode: 'Voice Mode',
  textMode: 'Text Mode',
  typeMessage: 'Type your response here...',
  replay: 'Replay',
  pause: 'Pause',
  resume: 'Resume',
  stop: 'Stop',
  retry: 'Retry',
  settings: 'Voice & Language Settings',
  ttsVoice: 'Assistant Voice',
  autoSelect: 'Auto-select best available voice',
  noVoicesAvailable: 'No matching device voice found — using browser fallback',
  speakingRate: 'Speaking Speed:',
  volume: 'Volume:',
  sttNotSupported: 'Speech recognition is not supported in this browser. Switched to Text Mode.',
  sttNotSupportedTitle: 'Voice Recognition Unavailable',
  sttNotSupportedDesc: 'Your browser does not support Web Speech Recognition. Please use Text Mode to type your complaint.',
  confirmComplaint: 'Confirm Complaint',
  confirmSubmit: 'Confirm & Submit',
  complaintSummary: 'Complaint Summary',
  complaintSubmitted: 'Complaint Registered',
  complaintRegistered: 'Your complaint has been saved!',
  yourComplaintIdIs: 'Your unique Complaint ID is:',
  saveComplaintId: 'Save this ID to track progress anytime.',
  complaintId: 'Complaint ID',
  category: 'Category',
  description: 'Description',
  location: 'Location',
  photo: 'Photo',
  status: 'Status',
  submitted: 'Submitted',
  underReview: 'Under Review',
  inProgress: 'In Progress',
  resolved: 'Resolved',
  rejected: 'Rejected',
  pending: 'Pending',
  totalComplaints: 'Total Complaints',
  recentComplaints: 'Recent Complaints',
  recentComplaintsDesc: 'Click any complaint to view its progress timeline',
  noComplaintsYet: 'No complaints submitted yet',
  noComplaintsDesc: 'Use Voice Saathi or the guided form to report your first civic issue.',
  fileFirstComplaint: 'Report First Issue',
  viewAllComplaints: 'View All Complaints',
  quickActions: 'Quick Actions',
  submit: 'Submit',
  submitComplaint: 'Submit Complaint',
  submitting: 'Submitting...',
  cancel: 'Cancel',
  save: 'Save',
  edit: 'Edit Details',
  delete: 'Delete',
  close: 'Close',
  back: 'Back',
  next: 'Next',
  previous: 'Previous',
  refresh: 'Refresh',
  search: 'Search',
  loading: 'Loading...',
  loadFailed: 'Could not load data. Please check your connection or emulator status.',
  error: 'Error',
  success: 'Success',
  noComplaints: 'No complaints found',
  noComplaintsFound: 'No complaints match your current search or filters.',
  noInternet: 'You are currently offline. Drafts are saved locally; submission requires connectivity.',
  demoMode: 'Interactive Sandbox',
  prototypeNotice: 'Suno Saathi Public Civic Grievance Redressal & Citizen Status Tracking Portal — Protected under Municipal Data Retention & Privacy Policy.',
  voiceFirst: 'Voice-First Reporting',
  voiceFirstDesc: 'Report civic issues simply by speaking in your everyday language without typing.',
  multiLanguage: 'Multilingual Support',
  multiLanguageDesc: 'Supports Hindi, English, Hinglish, and Bhojpuri/Maithili where supported by your browser.',
  securePrivate: 'Role-Based Privacy',
  securePrivateDesc: 'Personal complaint details are private to you; public tracking never exposes PII.',
  forEveryone: 'Built for Every Citizen',
  forEveryoneDesc: 'Large buttons, clear icons, and simple audio prompts for first-time smartphone users.',
  easyTracking: 'Transparent Tracking',
  easyTrackingDesc: 'Every complaint gets a unique SS-2026 ID with a clear timestamped status timeline.',
  offlineReady: 'Installable PWA',
  offlineReadyDesc: 'Works smoothly on mobile screens and protects unsaved complaint drafts.',
  categories: 'Civic Categories',
  languages: 'Supported Languages',
  voiceAccuracy: 'Voice + Text Modes',
  availability: 'Cloudflare Edge & D1 Ready',
  roadDamage: 'Road Damage / Potholes',
  roadDamageDesc: 'Broken roads, deep potholes, or damaged footpaths needing repair.',
  streetlight: 'Broken Streetlight',
  streetlightDesc: 'Non-working, flickering, or damaged streetlights causing dark spots.',
  waterSupply: 'Water Supply Problem',
  waterSupplyDesc: 'No water supply, contaminated water, low pressure, or pipe leaks.',
  garbage: 'Garbage / Sanitation',
  garbageDesc: 'Uncollected garbage, overflowing bins, or blocked drainage.',
  loginSubtitle: 'Sign in to submit and manage your civic complaints',
  registerSubtitle: 'Create your Suno Saathi citizen account',
  email: 'Email Address',
  password: 'Password',
  confirmPassword: 'Confirm Password',
  fullName: 'Full Name',
  fullNamePlaceholder: 'Enter your full name',
  passwordPlaceholder: 'Minimum 6 characters',
  confirmPasswordPlaceholder: 'Re-enter your password',
  emailRequired: 'Email is required',
  emailInvalid: 'Please enter a valid email address',
  passwordRequired: 'Password is required',
  passwordMinLength: 'Password must be at least 6 characters',
  confirmPasswordRequired: 'Please confirm your password',
  passwordsDontMatch: 'Passwords do not match',
  nameRequired: 'Name is required',
  nameMinLength: 'Name must be at least 2 characters',
  loginSuccess: 'Logged in successfully!',
  loginFailed: 'Login failed',
  registrationSuccess: 'Account created successfully!',
  registrationFailed: 'Registration failed',
  orContinueWith: 'Or try Local Demo Accounts',
  demoAccounts: 'Seeded Demo Credentials (Local Emulator)',
  noAccount: "Don't have an account?",
  hasAccount: 'Already have an account?',
  stepCategory: 'Select Category',
  stepCategoryDesc: 'Choose the type of civic issue',
  stepDescription: 'Problem Details',
  stepDescriptionDesc: 'Describe the problem clearly',
  stepLocation: 'Location',
  stepLocationDesc: 'Where is this problem located?',
  stepPhoto: 'Optional Photo',
  stepPhotoDesc: 'Attach a photo if available',
  selectCategory: 'Please select a complaint category',
  selectCategoryDesc: 'Tap one of the four civic categories below',
  describeProblem: 'Describe the Problem',
  describeProblemDesc: 'Write a short summary or tap the mic to dictate',
  descriptionPlaceholder: 'Example: Large potholes near Harmu Road market causing waterlogging...',
  enterDescription: 'Please enter a problem description',
  enterLocation: 'Enter Location',
  enterLocationDesc: 'Type your street, ward, village, or landmark, or use GPS',
  locationPlaceholder: 'e.g., Near Harmu Road Chowk, Ranchi',
  useCurrentLocation: 'Use Current GPS Location',
  gettingLocation: 'Detecting your location...',
  locationError: 'Location permission denied or unavailable. Please type your location manually.',
  geolocationNotSupported: 'Geolocation is not supported by your browser. Please type your location.',
  locationOptional: 'Precise GPS coordinates are optional. Manual landmark entry works fine.',
  addPhoto: 'Add Photo (Optional)',
  addPhotoDesc: 'Upload an image up to 5MB (JPEG, PNG, WebP)',
  clickToUpload: 'Click or tap to select a photo',
  imageFormats: 'JPEG, PNG, WebP or HEIC up to 5MB',
  removePhoto: 'Remove photo',
  preview: 'Preview',
  uploading: 'Uploading photo...',
  submissionFailed: 'Could not submit complaint. Please check your connection and try again.',
  complaintNotFound: 'No complaint found with that ID. Please check the format (e.g., SS-2026-000001).',
  enterComplaintId: 'Track Your Complaint',
  enterComplaintIdDesc: 'Enter your Complaint ID above to view its live status history.',
  submittedOn: 'Submitted on',
  lastUpdated: 'Last updated',
  statusTimeline: 'Status Progress Timeline',
  current: 'Current',
  updatedOn: 'Updated on',
  rejectionReason: 'Rejection Reason',
  rejectionReasonPlaceholder: 'Explain clearly why this complaint was rejected...',
  rejectionReasonRequired: 'A rejection reason is required when rejecting a complaint.',
  complaintPhoto: 'Complaint Photo',
  searchComplaints: 'Search by ID, description, or location...',
  filters: 'Filters',
  allStatus: 'All Statuses',
  allCategories: 'All Categories',
  dateRange: 'Date Range',
  clearFilters: 'Clear Filters',
  citizenId: 'Citizen UID',
  citizenIdLabel: 'Citizen',
  submittedCol: 'Submitted',
  actions: 'Actions',
  showing: 'Showing',
  of: 'of',
  complaints: 'complaints',
  complaintDetails: 'Complaint Details',
  updateStatus: 'Update Status',
  updatingStatusFor: 'Updating status for',
  newStatus: 'Select New Status',
  internalNote: 'Status Note / Remarks',
  internalNotePlaceholder: 'Enter action taken or remarks for the timeline...',
  loginRequired: 'Please sign in first to submit your complaint.',
  termsAgreement: 'I accept the ',
  termsOfService: 'Terms of Service',
  privacyPolicy: 'Privacy Policy',
  and: 'and',
  termsRequired: 'Please accept the terms to continue',
};

const hiOverrides: Record<string, string> = {
  appName: 'सुनो साथी',
  tagline: 'आवाज़ से सरकारी सेवा',
  home: 'होम',
  welcome: 'स्वागत है',
  welcomeBack: 'वापसी पर स्वागत है,',
  citizen: 'नागरिक',
  login: 'लॉगिन करें',
  register: 'रजिस्टर करें',
  logout: 'लॉगआउट',
  dashboard: 'डैशबोर्ड',
  adminDashboard: 'एडमिन डैशबोर्ड',
  adminDashboardSubtitle: 'नागरिक शिकायतों की समीक्षा करें और स्थिति अपडेट करें',
  dashboardSubtitle: 'अपनी शिकायतें देखें या आवाज़ से नई शिकायत दर्ज करें',
  newComplaint: 'अपनी समस्या बताएं',
  newFormComplaint: 'फॉर्म से शिकायत',
  newComplaintSubtitle: 'चरण-दर-चरण अपनी समस्या दर्ज करें',
  trackComplaint: 'शिकायत ट्रैक करें',
  trackComplaintSubtitle: 'स्थिति देखने के लिए अपनी शिकायत आईडी (जैसे SS-2026-000001) दर्ज करें',
  trackComplaintDesc: 'शिकायत आईडी से ताज़ा स्थिति जानें',
  myComplaints: 'मेरी शिकायतें',
  myComplaintsDesc: 'अपने खाते से दर्ज सभी शिकायतें देखें',
  profile: 'प्रोफाइल',
  language: 'भाषा',
  preferredLanguage: 'पसंदीदा भाषा',
  voiceAssistant: 'वॉइस साथी',
  voiceAssistantSubtitle: 'अपनी भाषा में बोलकर शिकायत दर्ज करें — कोई जटिल फॉर्म नहीं',
  voiceComplaint: 'बोलकर शिकायत दर्ज करें',
  voiceComplaintDesc: 'अपनी समस्या बोलें, सुनो साथी मदद करेगा',
  startListening: 'बोलने के लिए दबाएं',
  stopListening: 'सुनना बंद करें',
  listening: 'सुन रहा हूँ...',
  speaking: 'बोल रहा हूँ...',
  speakNow: 'अब बोलें',
  voiceMode: 'वॉइस मोड',
  textMode: 'टेक्स्ट मोड',
  typeMessage: 'यहाँ अपना संदेश लिखें...',
  replay: 'फिर से सुनें',
  pause: 'रोकें',
  resume: 'जारी रखें',
  stop: 'बंद करें',
  retry: 'दोबारा कोशिश करें',
  settings: 'आवाज़ और भाषा सेटिंग्स',
  confirmComplaint: 'शिकायत की पुष्टि करें',
  confirmSubmit: 'पुष्टि करें और जमा करें',
  complaintSummary: 'शिकायत का सारांश',
  complaintSubmitted: 'शिकायत दर्ज हो गई',
  complaintRegistered: 'आपकी शिकायत सफलतापूर्वक दर्ज हो गई है!',
  yourComplaintIdIs: 'आपकी शिकायत आईडी है:',
  saveComplaintId: 'ट्रैक करने के लिए इस आईडी को सुरक्षित रखें।',
  complaintId: 'शिकायत आईडी',
  category: 'श्रेणी',
  description: 'विवरण',
  location: 'लोकेशन',
  photo: 'फोटो',
  status: 'स्थिति',
  submitted: 'जमा किया गया',
  underReview: 'समीक्षाधीन',
  inProgress: 'कार्य प्रगति पर',
  resolved: 'हल हो गया',
  rejected: 'अस्वीकृत',
  pending: 'लंबित',
  totalComplaints: 'कुल शिकायतें',
  recentComplaints: 'हाल की शिकायतें',
  noComplaintsYet: 'अभी तक कोई शिकायत दर्ज नहीं है',
  fileFirstComplaint: 'पहली शिकायत दर्ज करें',
  quickActions: 'त्वरित विकल्प',
  submitComplaint: 'शिकायत जमा करें',
  submitting: 'जमा हो रहा है...',
  cancel: 'रद्द करें',
  edit: 'विवरण बदलें',
  close: 'बंद करें',
  back: 'वापस',
  next: 'आगे',
  refresh: 'रीफ्रेश करें',
  search: 'खोजें',
  loading: 'लोड हो रहा है...',
  demoMode: 'डेमो वातावरण — प्रोटोटाइप',
  prototypeNotice: 'स्वतंत्र हैकाथॉन प्रोटोटाइप: यह आधिकारिक सरकारी पोर्टल नहीं है। शिकायतें वास्तविक सरकारी विभागों को नहीं भेजी जातीं।',
  roadDamage: 'सड़क खराबी / गड्ढे',
  streetlight: 'स्ट्रीट लाइट खराब',
  waterSupply: 'पानी की समस्या',
  garbage: 'कचरा / सफाई',
  useCurrentLocation: 'वर्तमान GPS लोकेशन उपयोग करें',
  statusTimeline: 'स्थिति प्रगति समयरेखा',
};

const hinglishOverrides: Record<string, string> = {
  appName: 'Suno Saathi',
  tagline: 'Awaaz Se Sarkari Seva',
  welcome: 'Swagat Hai',
  welcomeBack: 'Wapas swagat hai,',
  login: 'Login Karein',
  register: 'Register Karein',
  logout: 'Logout Karein',
  newComplaint: 'Apni Samasya Batayein',
  trackComplaint: 'Complaint Track Karein',
  myComplaints: 'Meri Complaints',
  language: 'Bhasha',
  listening: 'Sun Raha Hoon...',
  speaking: 'Bol Raha Hoon...',
  startListening: 'Bolne Ke Liye Dabayein',
  stopListening: 'Sunna Band Karein',
  voiceComplaint: 'Bolkar Complaint Karein',
  confirmSubmit: 'Confirm Aur Submit Karein',
  submitted: 'Submitted',
  underReview: 'Under Review',
  inProgress: 'Kaam Chalu Hai',
  resolved: 'Hal Ho Gaya',
  rejected: 'Rejected',
  demoMode: 'Demo Environment — Prototype',
  prototypeNotice: 'Ye ek independent hackathon prototype hai, official government portal nahi hai. Complaints real government departments ko nahi bheji jati.',
  roadDamage: 'Sadak Kharabi / Gaddhe',
  streetlight: 'Streetlight Kharab',
  waterSupply: 'Pani Ki Samasya',
  garbage: 'Kachra / Safai',
};

const bhojpuriOverrides: Record<string, string> = {
  ...hiOverrides,
  welcome: 'स्वागत बा',
  login: 'लॉगिन करीं',
  register: 'रजिस्टर करीं',
  logout: 'लॉगआउट करीं',
  newComplaint: 'अपन समस्या बताईं',
  trackComplaint: 'शिकायत ट्रैक करीं',
  myComplaints: 'हमार शिकायत',
  listening: 'सुन तानी...',
  prototypeNotice: 'ई एक स्वतंत्र हैकाथॉन प्रोटोटाइप बा। शिकायत असली सरकारी विभाग के ना भेजल जाला।',
};

const maithiliOverrides: Record<string, string> = {
  ...hiOverrides,
  welcome: 'स्वागत अछि',
  login: 'लॉगिन करौं',
  register: 'रजिस्टर करौं',
  logout: 'लॉगआउट करौं',
  newComplaint: 'अपन समस्या बतबौं',
  trackComplaint: 'शिकायत ट्रैक करौं',
  myComplaints: 'हमर शिकायत',
  listening: 'सुन तनि...',
  prototypeNotice: 'ई एक स्वतंत्र हैकाथॉन प्रोटोटाइप अछि। शिकायत असली सरकारी विभाग के नै भेजल जाइत।',
};

const translations: Record<Language, Record<string, string>> = {
  en: enBase,
  hi: { ...enBase, ...hiOverrides },
  hinglish: { ...enBase, ...hinglishOverrides },
  bhojpuri: { ...enBase, ...bhojpuriOverrides },
  maithili: { ...enBase, ...maithiliOverrides },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [autoDetect, setAutoDetectState] = useState<boolean>(() => {
    try {
      const savedAuto = localStorage.getItem('sunosaathi-lang-auto');
      return savedAuto !== 'false';
    } catch {
      return true;
    }
  });

  const [predictedReason, setPredictedReason] = useState<string>(
    () => predictLanguageFromText(undefined, 'en').reason
  );

  const [currentLanguage, setCurrentLanguage] = useState<Language>(() => {
    try {
      const savedAuto = localStorage.getItem('sunosaathi-lang-auto');
      const saved = localStorage.getItem('sunosaathi-language') as Language | null;
      if (savedAuto === 'false' && saved && ['hi', 'en', 'hinglish', 'bhojpuri', 'maithili'].includes(saved)) {
        return saved;
      }
      return predictLanguageFromText(undefined, 'en').language;
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('sunosaathi-language', currentLanguage);
      localStorage.setItem('sunosaathi-lang-auto', String(autoDetect));
    } catch {
      // Ignore
    }
  }, [currentLanguage, autoDetect]);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<Language>;
      if (customEvent.detail) {
        setAutoDetectState(false);
        setCurrentLanguage(customEvent.detail);
      }
    };
    window.addEventListener('language-change', handler);
    return () => window.removeEventListener('language-change', handler);
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setAutoDetectState(false);
    setPredictedReason('Manually selected');
    setCurrentLanguage(lang);
  }, []);

  const setAutoDetect = useCallback((enabled: boolean) => {
    setAutoDetectState(enabled);
    if (enabled) {
      const initial = predictLanguageFromText(undefined, 'en');
      setCurrentLanguage(initial.language);
      setPredictedReason(initial.reason);
    } else {
      setPredictedReason('Manually selected');
    }
  }, []);

  const predictLanguage = useCallback(
    (text?: string): Language => {
      if (!autoDetect) return currentLanguage;
      const result = predictLanguageFromText(text, currentLanguage);
      setCurrentLanguage(result.language);
      setPredictedReason(result.reason);
      return result.language;
    },
    [autoDetect, currentLanguage]
  );

  const applyDetectedLanguage = useCallback(
    (lang: Language, reason = 'Auto-detected from speech') => {
      if (!autoDetect) return;
      setCurrentLanguage(lang);
      setPredictedReason(reason);
    },
    [autoDetect]
  );

  const t = useCallback(
    (key: string, params?: Record<string, string>) => {
      let translation = translations[currentLanguage]?.[key] || translations.en[key] || key;
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          translation = translation.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
        });
      }
      return translation;
    },
    [currentLanguage]
  );

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        autoDetect,
        predictedReason,
        setLanguage,
        setAutoDetect,
        predictLanguage,
        applyDetectedLanguage,
        supportedLanguages: SUPPORTED_LANGUAGES,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
