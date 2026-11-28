import { useState, useCallback, useEffect, useRef } from 'react';
import {
  speak,
  stopSpeaking,
  pauseSpeaking,
  resumeSpeaking,
  ensureVoicesLoaded,
  isSpeakingNow,
  isPausedNow,
  isTTSSupported,
  getVoiceAvailability,
} from '../voice/ttsService';
import {
  fetchAuthConfig,
  synthesizeElevenLabsSpeech,
  ELEVENLABS_SOFT_VOICES,
} from '../services/voiceApiService';
import type { Language, TTSOptions, VoiceAvailabilityInfo } from '../voice/voiceTypes';

const STORAGE_EL_VOICE = 'sunosaathi-elevenlabs-voice';
const STORAGE_SYS_VOICE = 'sunosaathi-system-voice';
const STORAGE_VOICE_ENGINE = 'sunosaathi-voice-engine'; // 'auto' | 'browser'

export function useTextToSpeech(language: Language) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoiceState] = useState<SpeechSynthesisVoice | null>(null);
  const [elevenLabsVoiceId, setElevenLabsVoiceIdState] = useState<string>(
    () => (typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_EL_VOICE)) || 'EXAVITQu4vr4xnSDxMaL'
  );
  const [voiceEngine, setVoiceEngineState] = useState<'auto' | 'browser'>(
    () =>
      ((typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_VOICE_ENGINE)) as
        | 'auto'
        | 'browser') || 'auto'
  );
  const [speakingRate, setSpeakingRate] = useState(1.0);
  const [volume, setVolume] = useState(1.0);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [elevenLabsReady, setElevenLabsReady] = useState(false);
  const isMountedRef = useRef(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const elevenLabsVoiceIdRef = useRef(elevenLabsVoiceId);
  const voiceEngineRef = useRef(voiceEngine);
  const selectedVoiceRef = useRef<SpeechSynthesisVoice | null>(selectedVoice);

  const cleanupAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }, []);

  const setSelectedVoice = useCallback((voice: SpeechSynthesisVoice | null) => {
    selectedVoiceRef.current = voice;
    setSelectedVoiceState(voice);
    try {
      if (voice) {
        localStorage.setItem(STORAGE_SYS_VOICE, voice.name);
        // Choosing an explicit device voice switches active playback to browser voice
        localStorage.setItem(STORAGE_VOICE_ENGINE, 'browser');
        voiceEngineRef.current = 'browser';
        setVoiceEngineState('browser');
      } else {
        localStorage.removeItem(STORAGE_SYS_VOICE);
        localStorage.setItem(STORAGE_VOICE_ENGINE, 'auto');
        voiceEngineRef.current = 'auto';
        setVoiceEngineState('auto');
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setElevenLabsVoiceId = useCallback((voiceId: string) => {
    elevenLabsVoiceIdRef.current = voiceId;
    voiceEngineRef.current = 'auto';
    setElevenLabsVoiceIdState(voiceId);
    try {
      localStorage.setItem(STORAGE_EL_VOICE, voiceId);
      localStorage.setItem(STORAGE_VOICE_ENGINE, 'auto');
      setVoiceEngineState('auto');
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void fetchAuthConfig()
      .then((cfg) => {
        if (!isMountedRef.current) return;
        setElevenLabsReady(cfg.elevenLabsEnabled);
        const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_EL_VOICE) : null;
        if (!saved && cfg.elevenLabsVoiceId) {
          elevenLabsVoiceIdRef.current = cfg.elevenLabsVoiceId;
          setElevenLabsVoiceIdState(cfg.elevenLabsVoiceId);
        }
      })
      .catch(() => undefined);

    ensureVoicesLoaded()
      .then((voices) => {
        if (!isMountedRef.current) return;
        setAvailableVoices(voices);
        setVoicesLoaded(true);
        try {
          const savedName = localStorage.getItem(STORAGE_SYS_VOICE);
          if (savedName) {
            const match = voices.find((v) => v.name === savedName) || null;
            if (match) {
              selectedVoiceRef.current = match;
              setSelectedVoiceState(match);
            }
          }
        } catch {
          // Ignore
        }
      })
      .catch(() => {
        if (isMountedRef.current) setVoicesLoaded(true);
      });

    return () => {
      isMountedRef.current = false;
      cleanupAudio();
      stopSpeaking();
    };
  }, [cleanupAudio]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (!isMountedRef.current) return;
      const htmlPlaying = Boolean(
        audioRef.current && !audioRef.current.paused && !audioRef.current.ended
      );
      const htmlPaused = Boolean(audioRef.current && audioRef.current.paused && !audioRef.current.ended);
      setIsSpeaking(htmlPlaying || isSpeakingNow());
      setIsPaused(htmlPaused || isPausedNow());
    }, 220);
    return () => clearInterval(timer);
  }, []);

  const speakText = useCallback(
    async (options: TTSOptions): Promise<void> => {
      if (!isMountedRef.current) return;
      cleanupAudio();
      stopSpeaking();
      setIsSpeaking(true);
      setIsPaused(false);

      // Use ElevenLabs multilingual soft voice when enabled and not explicitly overridden to a device voice
      if (elevenLabsReady && voiceEngineRef.current === 'auto') {
        const blob = await synthesizeElevenLabsSpeech(options.text, elevenLabsVoiceIdRef.current);
        if (blob && isMountedRef.current) {
          try {
            const url = URL.createObjectURL(blob);
            audioUrlRef.current = url;
            const audio = new Audio(url);
            audio.volume = options.volume ?? volume;
            audio.playbackRate = options.rate ?? speakingRate;
            audioRef.current = audio;

            const played = await new Promise<boolean>((resolve) => {
              audio.onplay = () => {
                if (isMountedRef.current) {
                  setIsSpeaking(true);
                  setIsPaused(false);
                }
                options.onStart?.();
              };
              audio.onended = () => {
                cleanupAudio();
                if (isMountedRef.current) {
                  setIsSpeaking(false);
                  setIsPaused(false);
                }
                options.onEnd?.();
                resolve(true);
              };
              audio.onerror = () => {
                cleanupAudio();
                if (isMountedRef.current) {
                  setIsSpeaking(false);
                  setIsPaused(false);
                }
                resolve(false);
              };
              void audio.play().catch((err) => {
                cleanupAudio();
                options.onError?.(err instanceof Error ? err.message : 'autoplay_blocked');
                resolve(false);
              });
            });
            if (played) return;
          } catch {
            cleanupAudio();
          }
        }
      }

      // Browser SpeechSynthesis playback (honors selectedVoice or auto soft voice)
      await speak({
        ...options,
        rate: options.rate ?? speakingRate,
        volume: options.volume ?? volume,
        voice: options.voice ?? selectedVoiceRef.current,
        onStart: () => {
          if (isMountedRef.current) {
            setIsSpeaking(true);
            setIsPaused(false);
          }
          options.onStart?.();
        },
        onEnd: () => {
          if (isMountedRef.current) {
            setIsSpeaking(false);
            setIsPaused(false);
          }
          options.onEnd?.();
        },
        onError: (msg) => {
          if (isMountedRef.current) {
            setIsSpeaking(false);
            setIsPaused(false);
          }
          options.onError?.(msg);
        },
      });
    },
    [cleanupAudio, elevenLabsReady, speakingRate, volume]
  );

  const stop = useCallback(() => {
    cleanupAudio();
    stopSpeaking();
    if (isMountedRef.current) {
      setIsSpeaking(false);
      setIsPaused(false);
    }
  }, [cleanupAudio]);

  const pause = useCallback(() => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    } else {
      pauseSpeaking();
    }
    if (isMountedRef.current) setIsPaused(true);
  }, []);

  const resume = useCallback(() => {
    if (audioRef.current && audioRef.current.paused) {
      void audioRef.current.play();
    } else {
      resumeSpeaking();
    }
    if (isMountedRef.current) setIsPaused(false);
  }, []);

  const availability: VoiceAvailabilityInfo = getVoiceAvailability(language, availableVoices);

  return {
    speak: speakText,
    stop,
    pause,
    resume,
    isSpeaking,
    isPaused,
    ttsSupported: elevenLabsReady || isTTSSupported(),
    elevenLabsReady,
    elevenLabsVoices: ELEVENLABS_SOFT_VOICES,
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
    voicesLoaded,
    availability,
  };
}
