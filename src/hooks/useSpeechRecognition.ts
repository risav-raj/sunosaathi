import { useState, useCallback, useRef, useEffect } from 'react';
import {
  createRecognition,
  startRecognition,
  stopRecognition,
  abortRecognition,
  isSpeechRecognitionSupported,
  type BrowserSpeechRecognition,
} from '../voice/speechRecognitionService';
import { fetchAuthConfig, transcribeWithElevenLabs } from '../services/voiceApiService';
import type { Language, STTResult } from '../voice/voiceTypes';

export function useSpeechRecognition(onFinalTranscript?: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [elevenLabsSttReady, setElevenLabsSttReady] = useState(false);

  const nativeSupported = isSpeechRecognitionSupported();
  const canMediaRecord =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  const supported = nativeSupported || (elevenLabsSttReady && canMediaRecord);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const vadTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const latestInterimRef = useRef('');
  const finalEmittedRef = useRef(false);
  const onFinalRef = useRef(onFinalTranscript);
  const isMountedRef = useRef(true);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  const cleanupVadAndStream = useCallback(() => {
    if (vadTimerRef.current !== null) {
      window.clearInterval(vadTimerRef.current);
      vadTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const stopMediaRecorderOnly = useCallback(
    (discard: boolean) => {
      if (vadTimerRef.current !== null) {
        window.clearInterval(vadTimerRef.current);
        vadTimerRef.current = null;
      }
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        if (discard) {
          recorderRef.current.ondataavailable = null;
          recorderRef.current.onstop = null;
        }
        recorderRef.current.stop();
      }
      recorderRef.current = null;
      if (discard) {
        cleanupVadAndStream();
      }
    },
    [cleanupVadAndStream]
  );

  useEffect(() => {
    isMountedRef.current = true;
    void fetchAuthConfig()
      .then((cfg) => {
        if (isMountedRef.current) setElevenLabsSttReady(cfg.elevenLabsEnabled);
      })
      .catch(() => undefined);

    return () => {
      isMountedRef.current = false;
      if (recognitionRef.current) {
        abortRecognition(recognitionRef.current);
        recognitionRef.current = null;
      }
      stopMediaRecorderOnly(true);
    };
  }, [stopMediaRecorderOnly]);

  const startElevenLabsRecorder = useCallback(
    (language?: Language) => {
      if (!canMediaRecord) {
        setError('Microphone recording is not supported in this browser.');
        return;
      }
      void (async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (!isMountedRef.current) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;
          chunksRef.current = [];
          const recorder = new MediaRecorder(stream);
          recorderRef.current = recorder;

          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) chunksRef.current.push(ev.data);
          };

          recorder.onstop = () => {
            const recordedBlob = new Blob(chunksRef.current, {
              type: recorder.mimeType || 'audio/webm',
            });
            cleanupVadAndStream();
            if (!isMountedRef.current) return;
            setIsListening(false);
            if (recordedBlob.size === 0) return;
            setTranscript('Transcribing speech...');
            // Leave languageCode undefined when auto-detecting so ElevenLabs Scribe transcribes any language
            const langHint =
              language === 'hi' ? 'hin' : language === 'en' ? undefined : undefined;
            void transcribeWithElevenLabs(recordedBlob, langHint).then((res) => {
              if (!isMountedRef.current) return;
              setTranscript('');
              if (res?.text) {
                setFinalTranscript(res.text);
                onFinalRef.current?.(res.text);
              } else {
                setError('Could not hear clearly. Please tap the mic and speak again.');
              }
            });
          };

          recorder.start();
          setIsListening(true);

          // Automatic silence detection (stops 1.8s after speech ends, or max 15s)
          try {
            const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (AudioCtx) {
              const ctx = new AudioCtx();
              audioCtxRef.current = ctx;
              const source = ctx.createMediaStreamSource(stream);
              const analyser = ctx.createAnalyser();
              analyser.fftSize = 512;
              source.connect(analyser);
              const data = new Uint8Array(analyser.frequencyBinCount);
              let heardSpeech = false;
              let silentMs = 0;
              const startedAt = Date.now();

              vadTimerRef.current = window.setInterval(() => {
                if (!recorderRef.current || recorderRef.current.state !== 'recording') return;
                analyser.getByteTimeDomainData(data);
                let maxDev = 0;
                for (let i = 0; i < data.length; i++) {
                  const dev = Math.abs(data[i] - 128);
                  if (dev > maxDev) maxDev = dev;
                }
                if (maxDev > 8) {
                  heardSpeech = true;
                  silentMs = 0;
                } else if (heardSpeech) {
                  silentMs += 150;
                }
                if ((heardSpeech && silentMs >= 1800) || Date.now() - startedAt >= 15000) {
                  if (recorderRef.current.state === 'recording') {
                    recorderRef.current.stop();
                  }
                }
              }, 150);
            }
          } catch {
            // Manual stop remains available if AudioContext is unavailable
          }
        } catch {
          setError('Microphone access was blocked. Please allow mic permission.');
          setIsListening(false);
        }
      })();
    },
    [canMediaRecord, cleanupVadAndStream]
  );

  const startListening = useCallback(
    (language: Language) => {
      if (!supported) {
        setError('Speech recognition is not supported in this browser.');
        return;
      }

      if (recognitionRef.current) {
        abortRecognition(recognitionRef.current);
        recognitionRef.current = null;
      }
      stopMediaRecorderOnly(true);

      setTranscript('');
      setError(null);
      latestInterimRef.current = '';
      finalEmittedRef.current = false;

      // Prefer Browser Web Speech API for real-time interim transcripts & automatic end-of-speech
      if (nativeSupported) {
        const recognition = createRecognition({
          lang: language,
          continuous: false,
          interimResults: true,
          onResult: (result: STTResult) => {
            if (!isMountedRef.current) return;
            if (result.isFinal) {
              finalEmittedRef.current = true;
              latestInterimRef.current = '';
              setFinalTranscript(result.transcript);
              setTranscript('');
              onFinalRef.current?.(result.transcript);
            } else {
              latestInterimRef.current = result.transcript;
              setTranscript(result.transcript);
            }
            setError(null);
          },
          onError: (err) => {
            if (!isMountedRef.current) return;
            // Fallback to ElevenLabs multilingual Scribe if Web Speech API is blocked or fails on network/language
            if (
              elevenLabsSttReady &&
              canMediaRecord &&
              (err.error === 'network' ||
                err.error === 'language-not-supported' ||
                err.error === 'service-not-allowed')
            ) {
              recognitionRef.current = null;
              startElevenLabsRecorder(language);
              return;
            }
            setError(err.message);
            setIsListening(false);
          },
          onStart: () => {
            if (!isMountedRef.current) return;
            setIsListening(true);
            setError(null);
          },
          onEnd: () => {
            if (!isMountedRef.current) return;
            setIsListening(false);
            if (!finalEmittedRef.current && latestInterimRef.current.trim()) {
              const fallbackText = latestInterimRef.current.trim();
              latestInterimRef.current = '';
              finalEmittedRef.current = true;
              setFinalTranscript(fallbackText);
              setTranscript('');
              onFinalRef.current?.(fallbackText);
            }
          },
        });

        if (recognition) {
          recognitionRef.current = recognition;
          startRecognition(recognition);
        }
        return;
      }

      // Fallback for browsers without Web Speech API (Firefox, etc.)
      if (elevenLabsSttReady && canMediaRecord) {
        startElevenLabsRecorder(language);
      }
    },
    [
      supported,
      nativeSupported,
      elevenLabsSttReady,
      canMediaRecord,
      stopMediaRecorderOnly,
      startElevenLabsRecorder,
    ]
  );

  const stopListening = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
      return;
    }
    if (recognitionRef.current) {
      stopRecognition(recognitionRef.current);
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const abortListening = useCallback(() => {
    stopMediaRecorderOnly(true);
    if (recognitionRef.current) {
      abortRecognition(recognitionRef.current);
      recognitionRef.current = null;
    }
    latestInterimRef.current = '';
    setIsListening(false);
    setTranscript('');
  }, [stopMediaRecorderOnly]);

  const clearTranscript = useCallback(() => {
    setTranscript('');
    setFinalTranscript('');
    latestInterimRef.current = '';
    setError(null);
  }, []);

  return {
    startListening,
    stopListening,
    abortListening,
    isListening,
    transcript,
    finalTranscript,
    error,
    supported,
    clearTranscript,
  };
}
