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
import { fetchAuthConfig, synthesizeElevenLabsSpeech } from '../services/voiceApiService';
import type { Language, TTSOptions, VoiceAvailabilityInfo } from '../voice/voiceTypes';

export function useTextToSpeech(language: Language) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [speakingRate, setSpeakingRate] = useState(1.0);
  const [volume, setVolume] = useState(1.0);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [elevenLabsReady, setElevenLabsReady] = useState(false);
  const isMountedRef = useRef(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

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

  useEffect(() => {
    isMountedRef.current = true;
    void fetchAuthConfig()
      .then((cfg) => {
        if (isMountedRef.current) setElevenLabsReady(cfg.elevenLabsEnabled);
      })
      .catch(() => undefined);

    ensureVoicesLoaded()
      .then((voices) => {
        if (isMountedRef.current) {
          setAvailableVoices(voices);
          setVoicesLoaded(true);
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
    }, 250);
    return () => clearInterval(timer);
  }, []);

  const speakText = useCallback(
    async (options: TTSOptions) => {
      if (!isMountedRef.current) return;
      cleanupAudio();
      stopSpeaking();
      setIsSpeaking(true);
      setIsPaused(false);

      // Prefer ElevenLabs soft multilingual voice when configured on backend
      if (elevenLabsReady) {
        const blob = await synthesizeElevenLabsSpeech(options.text);
        if (blob && isMountedRef.current) {
          try {
            const url = URL.createObjectURL(blob);
            audioUrlRef.current = url;
            const audio = new Audio(url);
            audio.volume = options.volume ?? volume;
            audio.playbackRate = options.rate ?? speakingRate;
            audioRef.current = audio;

            await new Promise<void>((resolve) => {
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
                resolve();
              };
              audio.onerror = () => {
                cleanupAudio();
                if (isMountedRef.current) {
                  setIsSpeaking(false);
                  setIsPaused(false);
                }
                resolve();
              };
              void audio.play().catch(() => {
                cleanupAudio();
                resolve();
              });
            });
            return;
          } catch {
            cleanupAudio();
          }
        }
      }

      // Automatic fallback to browser SpeechSynthesis
      await speak({
        ...options,
        rate: options.rate ?? speakingRate,
        volume: options.volume ?? volume,
        voice: options.voice ?? selectedVoice,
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
    [cleanupAudio, elevenLabsReady, selectedVoice, speakingRate, volume]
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
