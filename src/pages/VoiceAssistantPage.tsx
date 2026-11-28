import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Volume2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Send,
  MessageSquare,
  Settings,
  ArrowLeft,
  CheckCircle,
  MapPin,
  Camera,
  AlertCircle,
  EyeOff,
  FileText,
  User,
  FolderOpen,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useVoiceConversation } from '../hooks/useVoiceConversation';
import {
  getRecognitionLanguageNote,
  isSpeechRecognitionSupported,
} from '../voice/speechRecognitionService';
import {
  createComplaint,
  getCategories,
  getComplaintsByUser,
  saveComplaintDraft,
} from '../services/complaintService';
import {
  detectCategoryFromText,
  isAffirmative,
  isNegative,
} from '../voice/voiceConversationController';
import { queryAiAssistant } from '../services/aiService';
import { getAccurateDeviceLocation } from '../services/locationService';
import { prepareComplaintPhoto, validateImageFile } from '../services/storageService';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { LiveCameraModal } from '../components/ui/LiveCameraModal';
import { ThemeToggleSwitch } from '../components/ui/ThemeToggleSwitch';
import { GoogleSignInButton } from '../components/ui/GoogleSignInButton';
import { toast } from '../components/ui/Toast';
import type { Complaint } from '../types';
import type {
  ComplaintCategory,
  ComplaintConversationData,
  ConversationStepId,
  Language,
  VoiceMode,
} from '../voice/voiceTypes';

export function VoiceAssistantPage() {
  const {
    t,
    currentLanguage,
    autoDetect,
    setAutoDetect,
    predictLanguage,
    applyDetectedLanguage,
    setLanguage,
    supportedLanguages,
  } = useLanguage();
  const { user, userProfile, login } = useAuth();
  const navigate = useNavigate();

  const [voiceMode, setVoiceMode] = useState<VoiceMode>(() =>
    isSpeechRecognitionSupported() ? 'voice' : 'text'
  );
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [autoMicEnabled, setAutoMicEnabled] = useState(true);
  const [expressAiMode, setExpressAiMode] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  // Chat history is hidden by default and separated from the Live Voice Session
  const [showChatHistory, setShowChatHistory] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [pendingSubmitData, setPendingSubmitData] = useState<ComplaintConversationData | null>(
    null
  );

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [generatedId, setGeneratedId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [storageNote, setStorageNote] = useState('');
  const [summaryTimestamp] = useState(() => new Date().toLocaleString());
  const [previousComplaints, setPreviousComplaints] = useState<Complaint[]>([]);
  const [loadingPrevious, setLoadingPrevious] = useState(false);
  const [pendingExpressBatch, setPendingExpressBatch] = useState<{
    items: Array<{ category: ComplaintCategory; description: string }>;
    language: Language;
  } | null>(null);
  const [expressPromptText, setExpressPromptText] = useState<string | null>(null);
  const [submittedGpsCoords, setSubmittedGpsCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy?: number;
  } | null>(null);
  const [uploadedGpsLabel, setUploadedGpsLabel] = useState<string | null>(null);
  const bgGpsRef = useRef<{
    latitude: number;
    longitude: number;
    accuracy?: number;
    locationText: string;
  } | null>(null);

  const captureBackgroundGps = useCallback(async (timeoutMs = 5000) => {
    const gpsData = await getAccurateDeviceLocation(currentLanguageRef.current, timeoutMs);
    if (gpsData) {
      bgGpsRef.current = gpsData;
      setUploadedGpsLabel(`${gpsData.latitude.toFixed(5)}, ${gpsData.longitude.toFixed(5)}`);
    }
    return gpsData;
  }, []);

  const handleUploadGpsLocation = useCallback(async () => {
    hasUserGestureRef.current = true;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      toast(t('geolocationNotSupported'), { variant: 'error' });
      return;
    }
    setLocating(true);
    try {
      const gps = await captureBackgroundGps(6000);
      if (!gps) {
        toast('Could not get device GPS. Please allow Location permission and try again.', {
          variant: 'warning',
        });
        return;
      }
      toast(
        `GPS Location uploaded: ${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)}`,
        { variant: 'success' }
      );
    } finally {
      setLocating(false);
    }
  }, [captureBackgroundGps, t]);

  useEffect(() => {
    void captureBackgroundGps(6000);
  }, [captureBackgroundGps]);

  const loadPreviousComplaints = useCallback(async () => {
    if (!user) {
      setPreviousComplaints([]);
      return;
    }
    setLoadingPrevious(true);
    try {
      const list = await getComplaintsByUser();
      setPreviousComplaints(list);
    } catch {
      // Non-blocking
    } finally {
      setLoadingPrevious(false);
    }
  }, [user]);

  useEffect(() => {
    void loadPreviousComplaints();
  }, [loadPreviousComplaints]);

  const hasUserGestureRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    speak,
    stop: stopTTS,
    pause: pauseTTS,
    resume: resumeTTS,
    isSpeaking,
    isPaused,
    ttsSupported,
    elevenLabsReady,
    elevenLabsVoices,
    elevenLabsVoiceId,
    setElevenLabsVoiceId,
    voiceEngine,
    availableVoices,
    selectedVoice,
    setSelectedVoice,
    speakingRate,
    setSpeakingRate,
    volume,
    setVolume,
    availability,
  } = useTextToSpeech(currentLanguage);

  const autoMicTimerRef = useRef<number | null>(null);
  const autoStartListeningRef = useRef<(lang: Language) => void>(() => {});
  const activeStepRef = useRef<ConversationStepId>('problem_description');
  const currentLanguageRef = useRef<Language>(currentLanguage);

  useEffect(() => {
    currentLanguageRef.current = currentLanguage;
  }, [currentLanguage]);

  const clearAutoMicTimer = useCallback(() => {
    if (autoMicTimerRef.current !== null) {
      window.clearTimeout(autoMicTimerRef.current);
      autoMicTimerRef.current = null;
    }
  }, []);

  const handleAssistantSpeak = useCallback(
    async (text: string) => {
      clearAutoMicTimer();
      if (!voiceOutputEnabled || voiceMode !== 'voice' || !hasUserGestureRef.current) {
        return;
      }
      const activeLang = currentLanguageRef.current;
      await speak({
        text,
        lang: activeLang,
        onEnd: () => {
          const currentStep = activeStepRef.current;
          const interactiveStep =
            currentStep !== 'completed' && currentStep !== 'cancelled';
          if (autoMicEnabled && interactiveStep && hasUserGestureRef.current) {
            autoMicTimerRef.current = window.setTimeout(() => {
              autoStartListeningRef.current(currentLanguageRef.current);
            }, 350);
          }
        },
      });
    },
    [voiceOutputEnabled, voiceMode, speak, autoMicEnabled, clearAutoMicTimer]
  );

  const completeIdRef = useRef<(id: string) => void>(() => {});

  const submitComplaintForUser = useCallback(
    async (data: ComplaintConversationData) => {
      setIsSubmitting(true);
      setStorageNote('');
      try {
        let photoUrl: string | null = null;
        if (data.photoFile) {
          try {
            const prepared = await prepareComplaintPhoto(data.photoFile);
            photoUrl = prepared.url;
          } catch (uploadErr) {
            const msg =
              uploadErr instanceof Error
                ? uploadErr.message
                : 'Could not attach photo; complaint saved without photo.';
            setStorageNote(msg);
            toast(msg, { variant: 'warning' });
          }
        }

        const savedId = await createComplaint({
          userId: user?.uid || '',
          category: data.category || 'road_damage',
          description: data.description || 'Voice complaint',
          locationText: data.locationText || 'Location not specified',
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          photoUrl,
          preferredLanguage: data.preferredLanguage,
        });

        setGeneratedId(savedId);
        setShowSuccessModal(true);
        completeIdRef.current(savedId);
        toast(`${t('complaintSubmitted')}: ${savedId}`, { variant: 'success' });
        void loadPreviousComplaints();
      } catch (err) {
        console.error('Voice complaint submission failed:', err);
        toast(err instanceof Error ? err.message : t('submissionFailed'), { variant: 'error' });
      } finally {
        setIsSubmitting(false);
      }
    },
    [user, t, loadPreviousComplaints]
  );

  const handleSubmission = useCallback(
    async (data: ComplaintConversationData) => {
      if (!user) {
        saveComplaintDraft({
          category: data.category || '',
          description: data.description || '',
          locationText: data.locationText || '',
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          preferredLanguage: data.preferredLanguage,
        });
        setPendingSubmitData(data);
        setAuthError('');
        setShowAuthModal(true);
        return;
      }
      await submitComplaintForUser(data);
    },
    [user, submitComplaintForUser]
  );

  const {
    step,
    messages,
    conversationData,
    startConversation,
    setLanguage: setControllerLang,
    sendInput,
    selectCategory,
    attachGPSLocation,
    attachPhoto,
    skipPhoto,
    editDetails,
    confirmSummary,
    cancelConversation,
    completeWithComplaintId,
    recordCustomTurn,
  } = useVoiceConversation({
    language: currentLanguage,
    onAssistantMessage: (text) => {
      void handleAssistantSpeak(text);
    },
    onReadyToSubmit: handleSubmission,
  });

  useEffect(() => {
    completeIdRef.current = completeWithComplaintId;
  }, [completeWithComplaintId]);

  useEffect(() => {
    if (user && pendingSubmitData && !isSubmitting) {
      const dataToSubmit = pendingSubmitData;
      setPendingSubmitData(null);
      setShowAuthModal(false);
      void submitComplaintForUser(dataToSubmit);
    }
  }, [user, pendingSubmitData, isSubmitting, submitComplaintForUser]);

  const hasStartedRef = useRef(false);

  const finalizeExpressSubmission = useCallback(
    async (
      batch: {
        items: Array<{ category: ComplaintCategory; description: string }>;
        language: Language;
      },
      photoFile?: File | null
    ) => {
      if (!user) return;
      setIsSubmitting(true);
      setStorageNote('');
      try {
        // Always grab a fresh high-accuracy GPS fix at submission time
        const gps = (await captureBackgroundGps(4500)) || bgGpsRef.current;
        let photoUrl: string | null = null;
        if (photoFile) {
          try {
            const prepared = await prepareComplaintPhoto(photoFile);
            photoUrl = prepared.url;
          } catch (uploadErr) {
            const msg =
              uploadErr instanceof Error
                ? uploadErr.message
                : 'Could not attach photo; complaint saved without photo.';
            setStorageNote(msg);
            toast(msg, { variant: 'warning' });
          }
        }

        // Location is taken strictly from the user's device GPS (never from spoken text)
        const deviceLocationText = gps?.locationText || 'Device GPS unavailable';
        const createdIds: string[] = [];
        for (const item of batch.items) {
          const savedId = await createComplaint({
            userId: user.uid,
            category: item.category,
            description: item.description,
            locationText: deviceLocationText,
            latitude: gps?.latitude ?? null,
            longitude: gps?.longitude ?? null,
            photoUrl,
            preferredLanguage: batch.language,
          });
          createdIds.push(savedId);
        }

        const joinedIds = createdIds.join(', ');
        setSubmittedGpsCoords(
          gps ? { latitude: gps.latitude, longitude: gps.longitude, accuracy: gps.accuracy } : null
        );
        setPendingExpressBatch(null);
        setExpressPromptText(null);
        setGeneratedId(createdIds[0]);
        setShowSuccessModal(true);
        completeIdRef.current(joinedIds);
        toast(
          createdIds.length > 1
            ? `AI separated & filed ${createdIds.length} complaints: ${joinedIds}`
            : `${t('complaintSubmitted')}: ${joinedIds}`,
          { variant: 'success' }
        );
        void loadPreviousComplaints();
      } catch (err) {
        toast(err instanceof Error ? err.message : t('submissionFailed'), { variant: 'error' });
      } finally {
        setIsSubmitting(false);
      }
    },
    [user, captureBackgroundGps, t, loadPreviousComplaints]
  );

  const handleCitizenTurn = useCallback(
    async (rawText: string, sttLangCode?: string) => {
      const cleaned = rawText.trim();
      if (!cleaned || isSubmitting) return;

      if (pendingExpressBatch) {
        if (isAffirmative(cleaned)) {
          fileInputRef.current?.click();
          return;
        }
        if (isNegative(cleaned)) {
          await finalizeExpressSubmission(pendingExpressBatch, null);
          return;
        }
        const reminder =
          pendingExpressBatch.language === 'hi'
            ? 'कृपया फोटो अपलोड करने के लिए हाँ कहें या बिना फोटो सबमिट करने के लिए नहीं कहें।'
            : 'Please say Yes to upload a photo for accuracy, or No to skip and submit.';
        setExpressPromptText(reminder);
        void handleAssistantSpeak(reminder);
        return;
      }

      let detectedLocalLang = autoDetect
        ? predictLanguage(cleaned)
        : currentLanguageRef.current;

      if (autoDetect && sttLangCode) {
        const norm = sttLangCode.toLowerCase();
        if (norm.startsWith('hin') || norm === 'hi') {
          detectedLocalLang = /[\u0900-\u097F]/.test(cleaned) ? 'hi' : 'hinglish';
          applyDetectedLanguage(detectedLocalLang, 'Detected from speech');
        } else if (norm.startsWith('bho')) {
          detectedLocalLang = 'bhojpuri';
          applyDetectedLanguage('bhojpuri', 'Detected Bhojpuri speech');
        } else if (norm.startsWith('mai')) {
          detectedLocalLang = 'maithili';
          applyDetectedLanguage('maithili', 'Detected Maithili speech');
        } else if (norm.startsWith('eng') || norm === 'en') {
          if (detectedLocalLang === 'en') {
            applyDetectedLanguage('en', 'Detected English speech');
          }
        }
      }

      currentLanguageRef.current = detectedLocalLang;
      setControllerLang(detectedLocalLang);

      let aiOverride: {
        detectedLanguage?: Language;
        category?: ComplaintCategory | null;
        locationHint?: string | null;
        reply?: string;
      } = {
        detectedLanguage: detectedLocalLang,
      };

      let separatedFromAi: Array<{
        category: ComplaintCategory;
        description: string;
        locationHint?: string | null;
      }> = [];

      if (step !== 'photo' && step !== 'summary' && step !== 'completed') {
        setAiThinking(true);
        try {
          const aiRes = await queryAiAssistant({
            message: cleaned,
            step,
            language: autoDetect ? 'auto' : detectedLocalLang,
          });
          if (aiRes.assisted) {
            const finalLang = autoDetect
              ? aiRes.detectedLanguage || detectedLocalLang
              : detectedLocalLang;
            currentLanguageRef.current = finalLang;
            setControllerLang(finalLang);
            if (autoDetect && aiRes.detectedLanguage) {
              applyDetectedLanguage(aiRes.detectedLanguage, 'Auto-detected by assistant');
            }
            if (Array.isArray(aiRes.separatedComplaints) && aiRes.separatedComplaints.length > 0) {
              separatedFromAi = aiRes.separatedComplaints;
            }
            aiOverride = {
              detectedLanguage: finalLang,
              category: aiRes.category,
              locationHint: aiRes.locationHint,
              reply: aiRes.reply || undefined,
            };
          }
        } catch {
          // Graceful fallback with local detected language
        } finally {
          setAiThinking(false);
        }
      }

      // Express AI Mode: user simply speaks the problem; AI separates & submits with background GPS automatically
      if (
        expressAiMode &&
        user &&
        (step === 'problem_description' || step === 'category_clarification')
      ) {
        let requestsToFile = separatedFromAi;

        if (requestsToFile.length === 0) {
          const clauses = cleaned
            .split(/\b(?:and|aur|also|plus)\b|,|;/i)
            .map((c) => c.trim())
            .filter(Boolean);
          const localItems: Array<{
            category: ComplaintCategory;
            description: string;
            locationHint?: string | null;
          }> = [];
          for (const clause of clauses) {
            const cat = detectCategoryFromText(clause);
            if (cat && !localItems.some((i) => i.category === cat)) {
              localItems.push({
                category: cat,
                description: clause,
                locationHint: aiOverride.locationHint || null,
              });
            }
          }
          if (localItems.length === 0) {
            const fallbackCat = aiOverride.category || detectCategoryFromText(cleaned);
            if (fallbackCat) {
              localItems.push({
                category: fallbackCat,
                description: cleaned,
                locationHint: aiOverride.locationHint || null,
              });
            }
          }
          requestsToFile = localItems;
        }

        if (requestsToFile.length > 0) {
          // Ensure device GPS is captured in background; never use spoken text as location
          if (!bgGpsRef.current) {
            void captureBackgroundGps(5000);
          }
          const finalLang = aiOverride.detectedLanguage || detectedLocalLang;
          const batch = {
            items: requestsToFile.map((item) => ({
              category: item.category,
              description: item.description,
            })),
            language: finalLang,
          };
          setPendingExpressBatch(batch);

          const photoQuestion =
            finalLang === 'hi'
              ? 'मैंने आपकी समस्या समझ ली है और आपके डिवाइस की GPS लोकेशन ले ली है। बेहतर सटीकता के लिए क्या आप फोटो अपलोड करना चाहेंगे?'
              : finalLang === 'hinglish'
                ? 'Maine aapki samasya samajh li hai aur device GPS location le li hai. Behtar accuracy ke liye kya aap photo upload karna chahenge?'
                : 'I understood your issue and captured your device GPS location. Would you like to upload a photo for more accuracy?';

          setExpressPromptText(photoQuestion);
          recordCustomTurn(cleaned, photoQuestion);
          return;
        }
      }

      const res = sendInput(cleaned, aiOverride);
      if (res.needsPhotoPicker) {
        fileInputRef.current?.click();
      }
    },
    [
      autoDetect,
      isSubmitting,
      pendingExpressBatch,
      finalizeExpressSubmission,
      handleAssistantSpeak,
      predictLanguage,
      applyDetectedLanguage,
      sendInput,
      setControllerLang,
      step,
      expressAiMode,
      user,
      captureBackgroundGps,
      recordCustomTurn,
    ]
  );

  const {
    startListening,
    stopListening,
    abortListening,
    isListening,
    transcript,
    error: sttError,
    supported: sttSupported,
  } = useSpeechRecognition((finalText, sttLangCode) => {
    if (finalText) {
      void handleCitizenTurn(finalText, sttLangCode);
    }
  });

  useEffect(() => {
    activeStepRef.current = step;
  }, [step]);

  useEffect(() => {
    autoStartListeningRef.current = (lang: Language) => {
      if (sttSupported && !isSubmitting && !isListening) {
        startListening(lang, { autoDetect });
      }
    };
  }, [sttSupported, isSubmitting, isListening, startListening, autoDetect]);

  useEffect(() => {
    return () => clearAutoMicTimer();
  }, [clearAutoMicTimer]);

  useEffect(() => {
    if (isSpeaking && isListening) {
      abortListening();
    }
  }, [isSpeaking, isListening, abortListening]);

  useEffect(() => {
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      startConversation(currentLanguage, userProfile?.name);
      // Attempt automatic voice introduction + auto-mic if browser gesture policy allows
      if (voiceOutputEnabled && voiceMode === 'voice') {
        hasUserGestureRef.current = true;
      }
    } else {
      setControllerLang(currentLanguage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLanguage, userProfile?.name]);

  const handleMicToggle = () => {
    clearAutoMicTimer();
    hasUserGestureRef.current = true;
    if (!sttSupported) {
      toast(t('sttNotSupported'), { variant: 'warning' });
      setVoiceMode('text');
      return;
    }
    if (isSpeaking) {
      stopTTS();
    }
    if (isListening) {
      stopListening();
    } else {
      startListening(currentLanguageRef.current, { autoDetect });
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    hasUserGestureRef.current = true;
    if (!textInput.trim() || isSubmitting) return;
    const submitted = textInput;
    setTextInput('');
    void handleCitizenTurn(submitted);
  };

  const handleShareGPS = async () => {
    hasUserGestureRef.current = true;
    if (!navigator.geolocation) {
      toast(t('geolocationNotSupported'), { variant: 'error' });
      return;
    }
    setLocating(true);
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
        });
      });
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      let locationText = `GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=${currentLanguage === 'hi' ? 'hi' : 'en'}`
        );
        if (res.ok) {
          const json = await res.json();
          if (json.display_name) locationText = json.display_name;
        }
      } catch {
        // Keep coordinates string if offline
      }
      attachGPSLocation(locationText, lat, lng);
    } catch {
      toast(t('locationError'), { variant: 'warning' });
    } finally {
      setLocating(false);
    }
  };

  const applySelectedPhotoFile = useCallback(
    (file: File) => {
      hasUserGestureRef.current = true;
      const validation = validateImageFile(file);
      if (!validation.valid) {
        toast(validation.error || 'Invalid image', { variant: 'error' });
        return;
      }
      if (pendingExpressBatch) {
        void finalizeExpressSubmission(pendingExpressBatch, file);
        return;
      }
      const preview = URL.createObjectURL(file);
      attachPhoto(file, preview);
    },
    [pendingExpressBatch, finalizeExpressSubmission, attachPhoto]
  );

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    applySelectedPhotoFile(file);
  };

  const handleSpeakSingleMessage = (text: string) => {
    hasUserGestureRef.current = true;
    if (isListening) abortListening();
    void speak({ text, lang: currentLanguage });
  };

  const handleReset = () => {
    clearAutoMicTimer();
    hasUserGestureRef.current = true;
    stopTTS();
    abortListening();
    setStorageNote('');
    setPendingExpressBatch(null);
    setExpressPromptText(null);
    startConversation(currentLanguage, userProfile?.name);
  };

  const handleInlineAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      await login(authEmail, authPassword);
      toast('Signed in! Submitting your complaint...', { variant: 'success' });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const categories = getCategories();
  const activeCat = categories.find((c) => c.id === conversationData.category);
  const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-6">
      {/* Minimal Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(user ? '/dashboard' : '/')}
            className="p-2 rounded-xl text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            aria-label={t('back')}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Voice Assistant
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Speak naturally in any language — AI handles the rest
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={showChatHistory ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setShowChatHistory((v) => !v)}
            icon={showChatHistory ? <EyeOff className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
            aria-label="Toggle chat history"
          >
            <span>{showChatHistory ? 'Hide Chat' : `Chat (${messages.length})`}</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShowSettings(true)}
            icon={<Settings className="h-4 w-4" />}
            aria-label="Open voice and customization settings"
          >
            <span className="sr-only sm:not-sr-only">Settings</span>
          </Button>
        </div>
      </div>

      {/* REDESIGNED MODERN VOICE SESSION CARD (No step tabs, no cluttered status pills) */}
      <Card
        padding="lg"
        className="relative overflow-hidden rounded-3xl text-center space-y-7 border border-slate-200/90 dark:border-slate-800 shadow-lg bg-gradient-to-b from-white via-slate-50/40 to-white dark:from-[#0e1729] dark:via-[#0b1322] dark:to-[#0e1729]"
      >
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-64 rounded-full bg-primary-200/30 dark:bg-primary-800/20 blur-3xl" />

        {/* Assistant Prompt */}
        {(expressPromptText || latestAssistant) && (
          <div className="relative max-w-xl mx-auto space-y-2.5">
            <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/70 border border-primary-200/70 dark:border-primary-800/70 px-3.5 py-1 rounded-full">
              Suno Saathi AI
            </span>
            <p className="text-lg sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 font-hindi leading-relaxed">
              {expressPromptText || latestAssistant?.content}
            </p>
            {ttsSupported && (
              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakSingleMessage(expressPromptText || latestAssistant?.content || '')
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-700 dark:text-primary-300 hover:underline"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>{t('replay')}</span>
                </button>
                {isSpeaking && (
                  <>
                    <span className="text-gray-300 dark:text-slate-700">•</span>
                    {isPaused ? (
                      <button
                        type="button"
                        onClick={resumeTTS}
                        className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300"
                      >
                        <Play className="h-3.5 w-3.5" /> {t('resume')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={pauseTTS}
                        className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300"
                      >
                        <Pause className="h-3.5 w-3.5" /> {t('pause')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={stopTTS}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400"
                    >
                      <Square className="h-3.5 w-3.5" /> {t('stop')}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Single Iconic Centered Mic Button */}
        {voiceMode === 'voice' && step !== 'summary' && step !== 'completed' && (
          <div className="relative flex flex-col items-center gap-4 py-3">
            <button
              type="button"
              onClick={handleMicToggle}
              disabled={!sttSupported || isSubmitting}
              aria-label={isListening ? t('stopListening') : t('startListening')}
              className={clsx(
                'relative h-28 w-28 rounded-full flex items-center justify-center text-white shadow-2xl transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-4 focus:ring-primary-300 dark:focus:ring-primary-800 disabled:opacity-50',
                isListening
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-gradient-to-br from-primary-600 to-primary-800 hover:from-primary-500 hover:to-primary-700'
              )}
            >
              {isListening && (
                <span className="absolute inset-0 rounded-full bg-red-400 animate-pulse-ring" />
              )}
              {isListening ? (
                <MicOff className="h-11 w-11 relative z-10" />
              ) : (
                <Mic className="h-11 w-11 relative z-10" />
              )}
            </button>

            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {isSubmitting
                ? 'Filing your complaint with GPS...'
                : aiThinking
                  ? 'Understanding your issue...'
                  : isListening
                    ? 'Listening... speak naturally'
                    : isSpeaking
                      ? t('speaking')
                      : 'Tap the microphone and speak your problem'}
            </p>

            {(isListening || isSpeaking) && (
              <div className="flex items-center gap-1.5 h-8">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className={isSpeaking ? 'speaking-wave' : 'voice-wave'}
                    style={{ animationDelay: `${i * 120}ms` }}
                  />
                ))}
              </div>
            )}

            {transcript && (
              <div className="w-full max-w-md p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100 font-hindi shadow-xs">
                {transcript}
              </div>
            )}
          </div>
        )}

        {/* Upload GPS Location Button (Available on all platforms & devices) */}
        {step !== 'completed' && (
          <div className="relative flex flex-col items-center gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={locating}
              disabled={isSubmitting}
              onClick={() => void handleUploadGpsLocation()}
              icon={<MapPin className="h-4 w-4" />}
            >
              {locating
                ? t('gettingLocation')
                : uploadedGpsLabel
                  ? `Update GPS Location (${uploadedGpsLabel})`
                  : 'Upload GPS Location'}
            </Button>
          </div>
        )}

        {/* Photo Accuracy Prompt Actions (Express AI Mode) */}
        {pendingExpressBatch && step !== 'completed' && (
          <div className="relative flex flex-wrap justify-center gap-3 pt-1 animate-fade-up">
            <Button
              type="button"
              variant="primary"
              disabled={isSubmitting}
              onClick={() => {
                hasUserGestureRef.current = true;
                setShowCameraModal(true);
              }}
              icon={<Camera className="h-4 w-4" />}
            >
              Click Live Photo
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={() => {
                hasUserGestureRef.current = true;
                fileInputRef.current?.click();
              }}
              icon={<FolderOpen className="h-4 w-4" />}
            >
              Upload from Folder
            </Button>
            <Button
              type="button"
              variant="ghost"
              loading={isSubmitting}
              onClick={() => {
                hasUserGestureRef.current = true;
                void finalizeExpressSubmission(pendingExpressBatch, null);
              }}
            >
              Skip Photo &amp; Submit
            </Button>
          </div>
        )}

        {/* Contextual Step Actions */}
        {step === 'category_clarification' && (
          <div className="flex flex-wrap justify-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  hasUserGestureRef.current = true;
                  selectCategory(cat.id as ComplaintCategory);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-medium bg-gray-50 dark:bg-slate-800 border border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-slate-700"
              >
                {cat.name[currentLanguage]}
              </button>
            ))}
          </div>
        )}

        {step === 'location' && (
          <div className="flex justify-center">
            <Button
              type="button"
              variant="secondary"
              onClick={() => void handleShareGPS()}
              loading={locating}
              icon={<MapPin className="h-4 w-4" />}
            >
              {locating ? t('gettingLocation') : t('useCurrentLocation')}
            </Button>
          </div>
        )}

        {step === 'photo' && (
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                hasUserGestureRef.current = true;
                setShowCameraModal(true);
              }}
              icon={<Camera className="h-4 w-4" />}
            >
              Click Live Photo
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                hasUserGestureRef.current = true;
                fileInputRef.current?.click();
              }}
              icon={<FolderOpen className="h-4 w-4" />}
            >
              Upload from Folder
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                hasUserGestureRef.current = true;
                skipPhoto();
              }}
            >
              Skip Photo
            </Button>
          </div>
        )}

        {step === 'summary' && (
          <div className="text-left p-5 rounded-2xl border-2 border-primary-200 dark:border-primary-800 bg-primary-50/40 dark:bg-slate-800/70 space-y-3">
            <h2 className="font-bold text-gray-900 dark:text-slate-100 text-base">
              {t('complaintSummary')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-xs text-gray-500 dark:text-slate-400 block">
                  {t('category')}
                </span>
                <span className="font-medium text-gray-900 dark:text-slate-100">
                  {activeCat?.name[currentLanguage] || conversationData.category}
                </span>
              </div>
              <div>
                <span className="text-xs text-gray-500 dark:text-slate-400 block">
                  {t('language')}
                </span>
                <span className="font-medium text-gray-900 dark:text-slate-100">
                  {conversationData.preferredLanguage.toUpperCase()}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-gray-500 dark:text-slate-400 block">
                  {t('description')}
                </span>
                <span className="text-gray-800 dark:text-slate-200">
                  {conversationData.description}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-gray-500 dark:text-slate-400 block">
                  {t('location')}
                </span>
                <span className="text-gray-800 dark:text-slate-200">
                  {conversationData.locationText}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-gray-500 dark:text-slate-400 block">Date &amp; Time</span>
                <span className="text-gray-700 dark:text-slate-300 text-xs">{summaryTimestamp}</span>
              </div>
            </div>

            {conversationData.photoPreview && (
              <img
                src={conversationData.photoPreview}
                alt="Attached preview"
                className="h-36 w-auto rounded-xl object-cover border border-gray-200 dark:border-slate-700"
              />
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                type="button"
                onClick={() => {
                  hasUserGestureRef.current = true;
                  confirmSummary();
                }}
                loading={isSubmitting}
              >
                {t('confirmComplaint')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  hasUserGestureRef.current = true;
                  editDetails();
                }}
                disabled={isSubmitting}
              >
                {t('edit')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  hasUserGestureRef.current = true;
                  cancelConversation();
                }}
                disabled={isSubmitting}
              >
                {t('cancel')}
              </Button>
            </div>
          </div>
        )}

        {step === 'completed' && (
          <div className="max-w-xl mx-auto p-5 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-left space-y-3 animate-fade-up">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
              <CheckCircle className="h-5 w-5 shrink-0" />
              <span>Assistant Follow-up</span>
            </div>
            <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
              Thank you for helping. Knowing us, it will be fixed soon. The assistant will see the
              thing, the problem, and the assistant will solve it.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              {generatedId && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate(`/track/${generatedId}`)}
                >
                  {t('trackComplaint')}
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleReset}
                icon={<RotateCcw className="h-4 w-4" />}
              >
                Lodge Another Grievance
              </Button>
            </div>
          </div>
        )}

        {/* Text Mode Fallback Input (shown only in Text Mode or when STT unsupported) */}
        {(voiceMode === 'text' || !sttSupported) && step !== 'summary' && step !== 'completed' && (
          <form onSubmit={handleTextSubmit} className="flex gap-2 max-w-lg mx-auto pt-2">
            <Input
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={t('typeMessage')}
              disabled={isSubmitting}
              className="flex-1"
            />
            <Button
              type="submit"
              disabled={!textInput.trim() || isSubmitting}
              icon={<Send className="h-4 w-4" />}
            >
              <span className="sr-only sm:not-sr-only">Send</span>
            </Button>
          </form>
        )}

        {sttError && (
          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2 max-w-lg mx-auto">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {sttError}
            </span>
            {sttSupported && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  hasUserGestureRef.current = true;
                  startListening(currentLanguage);
                }}
              >
                {t('retry')}
              </Button>
            )}
          </div>
        )}
      </Card>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        onChange={handlePhotoChange}
        className="hidden"
      />

      <LiveCameraModal
        open={showCameraModal}
        onOpenChange={setShowCameraModal}
        onCapture={applySelectedPhotoFile}
      />

      {/* MY PREVIOUS COMPLAINTS (Shows user's history + Sent By attribution) */}
      {user && (
        <Card padding="md" className="rounded-3xl space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary-600" />
              <h2 className="text-sm font-bold text-gray-900 dark:text-slate-100">
                My Previous Complaints ({previousComplaints.length})
              </h2>
            </div>
            <Badge variant="default">
              Sent by: {userProfile?.name || user.email}
            </Badge>
          </div>

          {loadingPrevious ? (
            <p className="text-xs text-gray-500 dark:text-slate-400 py-2">
              Loading your previous complaints...
            </p>
          ) : previousComplaints.length === 0 ? (
            <p className="text-xs text-gray-500 dark:text-slate-400 py-2">
              No previous complaints yet. Speak above to submit your first grievance.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {previousComplaints.map((item) => (
                <div
                  key={item.complaintId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-gray-900 dark:text-white">
                        {item.complaintId}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="text-xs text-gray-800 dark:text-slate-200 line-clamp-2">
                      {item.description}
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3 w-3" />
                        Sent by: {item.submittedByName || userProfile?.name || user.email}
                      </span>
                      <span>•</span>
                      <span className="truncate">{item.locationText}</span>
                      {item.latitude != null && item.longitude != null && (
                        <>
                          <span>•</span>
                          <span className="font-mono text-emerald-700 dark:text-emerald-400">
                            GPS: {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate(`/track/${item.complaintId}`)}
                    className="shrink-0"
                  >
                    Track
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* SEPARATED CHAT HISTORY PANEL (Hidden by default, toggled on demand) */}
      {showChatHistory && (
        <Card padding="md" className="rounded-3xl space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary-600" />
              <h2 className="text-sm font-bold text-gray-900 dark:text-slate-100">
                Separated Chat Transcript ({messages.length})
              </h2>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setShowChatHistory(false)}
            >
              Hide
            </Button>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-3">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={clsx('flex gap-2.5', isUser ? 'justify-end' : 'justify-start')}
                >
                  <div
                    className={clsx(
                      'max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm',
                      isUser
                        ? 'bg-primary-600 text-white rounded-br-sm'
                        : 'bg-gray-100 dark:bg-slate-800 text-gray-900 dark:text-slate-100 rounded-bl-sm'
                    )}
                  >
                    <p className="whitespace-pre-wrap font-hindi">{msg.content}</p>
                    {!isUser && ttsSupported && (
                      <button
                        type="button"
                        onClick={() => handleSpeakSingleMessage(msg.content)}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-primary-700 dark:text-primary-300 hover:underline"
                      >
                        <Volume2 className="h-3 w-3" /> {t('replay')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleTextSubmit} className="flex gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
            <Input
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={t('typeMessage')}
              disabled={isSubmitting}
              className="flex-1"
            />
            <Button
              type="submit"
              disabled={!textInput.trim() || isSubmitting}
              icon={<Send className="h-4 w-4" />}
            >
              Send
            </Button>
          </form>
        </Card>
      )}

      {/* SETTINGS MODAL (All customization hidden behind the ⚙️ Settings Icon) */}
      <Modal
        open={showSettings}
        onOpenChange={setShowSettings}
        title="Customization & Voice Settings"
        size="md"
      >
        <div className="space-y-5 text-sm">
          {/* Light / Dark Theme Switch */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700">
            <div>
              <p className="font-semibold text-gray-900 dark:text-slate-100">Theme Appearance</p>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Toggle between Light and Dark mode
              </p>
            </div>
            <ThemeToggleSwitch showLabel showStylePicker />
          </div>

          {/* Language Selector (Automatic Prediction Default) */}
          <div>
            <label className="block font-medium text-gray-700 dark:text-slate-300 mb-1.5">
              {t('language')}
            </label>
            <select
              aria-label={t('language')}
              value={autoDetect ? 'auto' : currentLanguage}
              onChange={(e) => {
                hasUserGestureRef.current = true;
                const val = e.target.value;
                if (val === 'auto') {
                  setAutoDetect(true);
                } else {
                  const lang = val as Language;
                  setLanguage(lang);
                  setControllerLang(lang);
                }
              }}
              className="w-full px-3 py-2.5 border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
            >
              <option value="auto">
                ✨ Automatic Prediction (Currently: {currentLanguage.toUpperCase()})
              </option>
              {supportedLanguages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.nativeName}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1.5">
              {availability.message} •{' '}
              {sttSupported ? getRecognitionLanguageNote(currentLanguage) : t('sttNotSupportedDesc')}
            </p>
          </div>

          {/* Input Mode */}
          <div>
            <label className="block font-medium text-gray-700 dark:text-slate-300 mb-1.5">
              Interaction Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                size="sm"
                variant={voiceMode === 'voice' ? 'primary' : 'secondary'}
                onClick={() => {
                  hasUserGestureRef.current = true;
                  setVoiceMode('voice');
                }}
                disabled={!sttSupported}
                icon={<Mic className="h-4 w-4" />}
              >
                {t('voiceMode')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={voiceMode === 'text' ? 'primary' : 'secondary'}
                onClick={() => {
                  hasUserGestureRef.current = true;
                  abortListening();
                  setVoiceMode('text');
                }}
                icon={<MessageSquare className="h-4 w-4" />}
              >
                {t('textMode')}
              </Button>
            </div>
          </div>

          {/* Voice Audio Toggle, Auto-Mic, AI Express & Chat Visibility */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Button
              type="button"
              size="sm"
              variant={voiceOutputEnabled ? 'primary' : 'secondary'}
              onClick={() => setVoiceOutputEnabled((v) => !v)}
            >
              {voiceOutputEnabled ? 'Audio: On' : 'Audio: Muted'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={autoMicEnabled ? 'primary' : 'secondary'}
              onClick={() => setAutoMicEnabled((v) => !v)}
            >
              {autoMicEnabled ? 'Auto-Mic: On' : 'Auto-Mic: Off'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={expressAiMode ? 'primary' : 'secondary'}
              onClick={() => setExpressAiMode((v) => !v)}
            >
              {expressAiMode ? 'AI Express: On' : 'Guided Steps'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={showChatHistory ? 'primary' : 'secondary'}
              onClick={() => setShowChatHistory((v) => !v)}
            >
              {showChatHistory ? 'Chat: Visible' : 'Chat: Hidden'}
            </Button>
          </div>

          {/* Unified Assistant Voice Selection (ElevenLabs Soft Voices + Browser Voices with live test) */}
          <div>
            <label className="block font-medium text-gray-700 dark:text-slate-300 mb-1.5">
              {t('ttsVoice')}
            </label>
            <select
              value={
                voiceEngine === 'browser' && selectedVoice
                  ? `sys:${selectedVoice.name}`
                  : elevenLabsReady
                    ? `el:${elevenLabsVoiceId}`
                    : selectedVoice
                      ? `sys:${selectedVoice.name}`
                      : ''
              }
              onChange={(e) => {
                hasUserGestureRef.current = true;
                const val = e.target.value;
                if (val.startsWith('el:')) {
                  const id = val.slice(3);
                  setSelectedVoice(null);
                  setElevenLabsVoiceId(id);
                } else if (val.startsWith('sys:')) {
                  const vName = val.slice(4);
                  const found = availableVoices.find((item) => item.name === vName) || null;
                  setSelectedVoice(found);
                } else {
                  setSelectedVoice(null);
                }
                const sample =
                  currentLanguage === 'hi'
                    ? 'नमस्ते, मैं सुनो साथी हूँ, आपका सहायक।'
                    : 'Namaste, I am Suno Saathi, your civic assistant.';
                window.setTimeout(() => {
                  void speak({ text: sample, lang: currentLanguage });
                }, 40);
              }}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
            >
              <option value="">{t('autoSelect')}</option>
              {elevenLabsReady && (
                <optgroup label="ElevenLabs Soft Voices">
                  {elevenLabsVoices.map((v) => (
                    <option key={v.id} value={`el:${v.id}`}>
                      {v.label} — {v.tone}
                    </option>
                  ))}
                </optgroup>
              )}
              {availableVoices.length > 0 && (
                <optgroup label="Device System Voices">
                  {availableVoices.map((voice) => (
                    <option key={`${voice.name}-${voice.lang}`} value={`sys:${voice.name}`}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-1">
              {elevenLabsReady
                ? 'Changing a voice plays a live preview immediately.'
                : 'Select a system voice to switch playback and hear a live preview.'}
            </p>
          </div>

          <div>
            <label className="block font-medium text-gray-700 dark:text-slate-300 mb-1">
              {t('speakingRate')} {speakingRate.toFixed(1)}x
            </label>
            <input
              type="range"
              min="0.6"
              max="1.6"
              step="0.1"
              value={speakingRate}
              onChange={(e) => setSpeakingRate(parseFloat(e.target.value))}
              className="w-full accent-primary-600"
            />
          </div>

          <div>
            <label className="block font-medium text-gray-700 dark:text-slate-300 mb-1">
              {t('volume')} {Math.round(volume * 100)}%
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full accent-primary-600"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-slate-800">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                handleReset();
                setShowSettings(false);
              }}
              icon={<RotateCcw className="h-4 w-4" />}
            >
              Reset Session
            </Button>
            <Button type="button" onClick={() => setShowSettings(false)}>
              {t('close')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Inline Sign-In Modal */}
      <Modal
        open={showAuthModal}
        onOpenChange={setShowAuthModal}
        title="Sign In to Save Your Complaint"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Your grievance details are ready. Sign in to register your complaint and receive a
            tracking reference number.
          </p>

          <GoogleSignInButton text="continue_with" onSuccess={() => setShowAuthModal(false)} />

          {authError && (
            <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {authError}
            </div>
          )}

          <form onSubmit={handleInlineAuth} className="space-y-3">
            <Input
              label={t('email')}
              type="email"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              required
            />
            <Input
              label={t('password')}
              type="password"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              required
              minLength={6}
            />
            <Button type="submit" fullWidth loading={authSubmitting}>
              Sign In &amp; Submit Complaint
            </Button>
          </form>
        </div>
      </Modal>

      {/* Complaint Success Modal */}
      <Modal
        open={showSuccessModal}
        onOpenChange={setShowSuccessModal}
        title={t('complaintSubmitted')}
        size="md"
      >
        <div className="text-center space-y-4">
          <CheckCircle className="h-14 w-14 text-green-600 mx-auto" />
          <p className="font-semibold text-gray-900 dark:text-slate-100">
            {t('complaintRegistered')}
          </p>
          <p className="text-sm text-gray-600 dark:text-slate-300">{t('yourComplaintIdIs')}</p>
          <div className="px-4 py-3 bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-slate-700 rounded-xl font-mono text-2xl font-bold text-primary-700 dark:text-primary-300">
            {generatedId}
          </div>
          {submittedGpsCoords && (
            <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 font-mono">
              Device GPS: {submittedGpsCoords.latitude.toFixed(6)}, {submittedGpsCoords.longitude.toFixed(6)}
              {submittedGpsCoords.accuracy ? ` (±${Math.round(submittedGpsCoords.accuracy)}m)` : ''}
            </div>
          )}
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-left text-xs sm:text-sm text-emerald-950 dark:text-emerald-100 leading-relaxed">
            Thank you for helping. Knowing us, it will be fixed soon. The assistant will see the
            thing, the problem, and the assistant will solve it.
          </div>
          {storageNote && (
            <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 p-2 rounded-lg">
              {storageNote}
            </p>
          )}
          <p className="text-xs text-gray-500 dark:text-slate-400">{t('saveComplaintId')}</p>
          <Button
            type="button"
            fullWidth
            onClick={() => {
              setShowSuccessModal(false);
              navigate(`/track/${generatedId}`);
            }}
          >
            {t('trackComplaint')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
