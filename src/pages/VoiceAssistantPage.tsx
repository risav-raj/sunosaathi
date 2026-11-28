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
  saveComplaintDraft,
} from '../services/complaintService';
import { queryAiAssistant } from '../services/aiService';
import { prepareComplaintPhoto, validateImageFile } from '../services/storageService';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { ThemeToggleSwitch } from '../components/ui/ThemeToggleSwitch';
import { GoogleSignInButton } from '../components/ui/GoogleSignInButton';
import { toast } from '../components/ui/Toast';
import type {
  ComplaintCategory,
  ComplaintConversationData,
  ConversationStepId,
  Language,
  VoiceMode,
} from '../voice/voiceTypes';

const STEP_LABELS: { id: ConversationStepId[]; label: string }[] = [
  { id: ['problem_description', 'category_clarification'], label: '1. Problem' },
  { id: ['category_followup'], label: '2. Details' },
  { id: ['location'], label: '3. Location' },
  { id: ['photo'], label: '4. Photo' },
  { id: ['summary', 'completed'], label: '5. Confirm' },
];

export function VoiceAssistantPage() {
  const {
    t,
    currentLanguage,
    autoDetect,
    setAutoDetect,
    predictLanguage,
    setLanguage,
    supportedLanguages,
  } = useLanguage();
  const { user, login, register: registerAccount } = useAuth();
  const navigate = useNavigate();

  const [voiceMode, setVoiceMode] = useState<VoiceMode>(() =>
    isSpeechRecognitionSupported() ? 'voice' : 'text'
  );
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  // Chat history is hidden by default and separated from the Live Voice Session
  const [showChatHistory, setShowChatHistory] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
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
    availableVoices,
    selectedVoice,
    setSelectedVoice,
    speakingRate,
    setSpeakingRate,
    volume,
    setVolume,
    availability,
  } = useTextToSpeech(currentLanguage);

  const handleAssistantSpeak = useCallback(
    async (text: string) => {
      if (!voiceOutputEnabled || voiceMode !== 'voice' || !hasUserGestureRef.current) {
        return;
      }
      await speak({ text, lang: currentLanguage });
    },
    [voiceOutputEnabled, voiceMode, speak, currentLanguage]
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
      } catch (err) {
        console.error('Voice complaint submission failed:', err);
        toast(err instanceof Error ? err.message : t('submissionFailed'), { variant: 'error' });
      } finally {
        setIsSubmitting(false);
      }
    },
    [user, t]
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

  const handleCitizenTurn = useCallback(
    async (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned || isSubmitting) return;

      if (autoDetect) {
        predictLanguage(cleaned);
      }

      let aiOverride:
        | {
            detectedLanguage?: Language;
            category?: ComplaintCategory | null;
            locationHint?: string | null;
            reply?: string;
          }
        | undefined;

      if (step !== 'photo' && step !== 'summary' && step !== 'completed') {
        setAiThinking(true);
        try {
          const aiRes = await queryAiAssistant({
            message: cleaned,
            step,
            language: autoDetect ? 'auto' : currentLanguage,
          });
          if (aiRes.assisted) {
            aiOverride = {
              detectedLanguage: autoDetect ? aiRes.detectedLanguage : currentLanguage,
              category: aiRes.category,
              locationHint: aiRes.locationHint,
              reply: aiRes.reply,
            };
            if (autoDetect && aiRes.detectedLanguage) {
              predictLanguage(cleaned);
            }
          }
        } catch {
          // Graceful fallback
        } finally {
          setAiThinking(false);
        }
      }

      const res = sendInput(cleaned, aiOverride);
      if (res.needsPhotoPicker) {
        fileInputRef.current?.click();
      }
    },
    [autoDetect, currentLanguage, isSubmitting, predictLanguage, sendInput, step]
  );

  const {
    startListening,
    stopListening,
    abortListening,
    isListening,
    transcript,
    error: sttError,
    supported: sttSupported,
  } = useSpeechRecognition((finalText) => {
    if (finalText) {
      void handleCitizenTurn(finalText);
    }
  });

  useEffect(() => {
    if (isSpeaking && isListening) {
      abortListening();
    }
  }, [isSpeaking, isListening, abortListening]);

  useEffect(() => {
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      startConversation(currentLanguage);
    } else {
      setControllerLang(currentLanguage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLanguage]);

  const handleMicToggle = () => {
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
      startListening(currentLanguage);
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

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    hasUserGestureRef.current = true;
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      toast(validation.error || 'Invalid image', { variant: 'error' });
      return;
    }
    const preview = URL.createObjectURL(file);
    attachPhoto(file, preview);
  };

  const handleSpeakSingleMessage = (text: string) => {
    hasUserGestureRef.current = true;
    if (isListening) abortListening();
    void speak({ text, lang: currentLanguage });
  };

  const handleReset = () => {
    hasUserGestureRef.current = true;
    stopTTS();
    abortListening();
    setStorageNote('');
    startConversation(currentLanguage);
  };

  const handleInlineAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      if (authTab === 'login') {
        await login(authEmail, authPassword);
      } else {
        await registerAccount(authEmail, authPassword, authName || 'Citizen', currentLanguage);
      }
      toast('Signed in! Submitting your complaint...', { variant: 'success' });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const categories = getCategories();
  const activeCat = categories.find((c) => c.id === conversationData.category);
  const currentStepIdx = STEP_LABELS.findIndex((s) => s.id.includes(step));
  const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-5">
      {/* Minimal Header: Live Session Controls + Hidden Chat Toggle + Settings Icon */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(user ? '/dashboard' : '/')}
            className="p-2 rounded-xl text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800"
            aria-label={t('back')}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Live Voice Session
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {autoDetect
                ? `Auto-Detected Language: ${currentLanguage.toUpperCase()}`
                : `Language: ${currentLanguage.toUpperCase()}`}{' '}
              • Customize in Settings ⚙️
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

      {/* 5-Step Progress Indicator */}
      <div className="grid grid-cols-5 gap-1.5">
        {STEP_LABELS.map((item, idx) => {
          const active = idx === currentStepIdx;
          const done = currentStepIdx > idx || step === 'completed';
          return (
            <div
              key={item.label}
              className={clsx(
                'px-2 py-1.5 rounded-lg text-center text-[11px] font-semibold border transition-colors',
                done
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300'
                  : active
                    ? 'bg-primary-600 border-primary-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-gray-500 dark:text-slate-400'
              )}
            >
              {item.label}
            </div>
          );
        })}
      </div>

      {/* LIVE VOICE SESSION CARD (Separated from full chat history & settings) */}
      <Card padding="lg" className="rounded-3xl text-center space-y-6">
        {/* Current Assistant Prompt Only */}
        {latestAssistant && (
          <div className="max-w-xl mx-auto space-y-2">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/60 px-3 py-1 rounded-full">
              Suno Saathi
            </span>
            <p className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-slate-100 font-hindi leading-relaxed">
              {latestAssistant.content}
            </p>
            {ttsSupported && (
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSpeakSingleMessage(latestAssistant.content)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-700 dark:text-primary-300 hover:underline"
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

        {/* Large Accessible Live Mic Control */}
        {voiceMode === 'voice' && step !== 'summary' && step !== 'completed' && (
          <div className="flex flex-col items-center gap-3 py-2">
            <button
              type="button"
              onClick={handleMicToggle}
              disabled={!sttSupported || isSubmitting}
              aria-label={isListening ? t('stopListening') : t('startListening')}
              className={clsx(
                'relative h-24 w-24 rounded-full flex items-center justify-center text-white shadow-xl transition-transform active:scale-95 focus:outline-none focus:ring-4 focus:ring-primary-300 disabled:opacity-50',
                isListening ? 'bg-red-600 hover:bg-red-700' : 'bg-primary-600 hover:bg-primary-700'
              )}
            >
              {isListening && (
                <span className="absolute inset-0 rounded-full bg-red-400 animate-pulse-ring" />
              )}
              {isListening ? (
                <MicOff className="h-10 w-10 relative z-10" />
              ) : (
                <Mic className="h-10 w-10 relative z-10" />
              )}
            </button>

            <p className="text-sm font-medium text-gray-700 dark:text-slate-300">
              {aiThinking
                ? 'Understanding your issue...'
                : isListening
                  ? t('listening')
                  : isSpeaking
                    ? t('speaking')
                    : t('startListening')}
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
              <div className="w-full max-w-md p-3 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm text-gray-800 dark:text-slate-100 font-hindi">
                {transcript}
              </div>
            )}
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
          <div className="flex justify-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                hasUserGestureRef.current = true;
                fileInputRef.current?.click();
              }}
              icon={<Camera className="h-4 w-4" />}
            >
              {t('addPhoto')}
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
            <ThemeToggleSwitch showLabel />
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

          {/* Voice Audio Toggle & Chat Visibility */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              size="sm"
              variant={voiceOutputEnabled ? 'primary' : 'secondary'}
              onClick={() => setVoiceOutputEnabled((v) => !v)}
            >
              {voiceOutputEnabled ? 'Assistant Audio: On' : 'Assistant Audio: Muted'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={showChatHistory ? 'primary' : 'secondary'}
              onClick={() => setShowChatHistory((v) => !v)}
            >
              {showChatHistory ? 'Chat History: Visible' : 'Chat History: Hidden'}
            </Button>
          </div>

          {/* TTS Voice Selection */}
          <div>
            <label className="block font-medium text-gray-700 dark:text-slate-300 mb-1.5">
              {t('ttsVoice')}
            </label>
            <select
              value={selectedVoice?.name || ''}
              onChange={(e) => {
                const v = availableVoices.find((item) => item.name === e.target.value) || null;
                setSelectedVoice(v);
              }}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
            >
              <option value="">{t('autoSelect')}</option>
              {availableVoices.map((voice) => (
                <option key={`${voice.name}-${voice.lang}`} value={voice.name}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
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
            Your grievance details are ready. Sign in or create a free citizen account to register
            your complaint and receive a tracking reference number.
          </p>

          <GoogleSignInButton text="continue_with" onSuccess={() => setShowAuthModal(false)} />

          <div className="flex border-b border-slate-200 dark:border-slate-800 text-sm font-medium">
            <button
              type="button"
              onClick={() => setAuthTab('login')}
              className={clsx(
                'flex-1 py-2 border-b-2',
                authTab === 'login'
                  ? 'border-primary-600 text-primary-700 dark:text-primary-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400'
              )}
            >
              {t('login')}
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('register')}
              className={clsx(
                'flex-1 py-2 border-b-2',
                authTab === 'register'
                  ? 'border-primary-600 text-primary-700 dark:text-primary-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400'
              )}
            >
              {t('register')}
            </button>
          </div>

          {authError && (
            <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {authError}
            </div>
          )}

          <form onSubmit={handleInlineAuth} className="space-y-3">
            {authTab === 'register' && (
              <Input
                label={t('fullName')}
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                required
              />
            )}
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
              {authTab === 'login' ? 'Sign In & Submit Complaint' : 'Register & Submit Complaint'}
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
              navigate(`/complaint/track/${generatedId}`);
            }}
          >
            {t('trackComplaint')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
