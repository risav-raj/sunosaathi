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
  const onFinalRef = useRef(onFinalTranscript);
  const isMountedRef = useRef(true);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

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
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const stopMediaRecorderOnly = useCallback((discard: boolean) => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      if (discard) {
        recorderRef.current.ondataavailable = null;
        recorderRef.current.onstop = null;
      }
      recorderRef.current.stop();
    }
    recorderRef.current = null;
    if (discard && streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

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

      // Prefer ElevenLabs MediaRecorder STT when configured & mic capture is available
      if (elevenLabsSttReady && canMediaRecord) {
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
              stream.getTracks().forEach((t) => t.stop());
              streamRef.current = null;
              if (!isMountedRef.current) return;
              setIsListening(false);
              if (recordedBlob.size === 0) return;
              setTranscript('Transcribing audio...');
              const langHint = language === 'hi' ? 'hin' : language === 'en' ? 'eng' : undefined;
              void transcribeWithElevenLabs(recordedBlob, langHint).then((res) => {
                if (!isMountedRef.current) return;
                setTranscript('');
                if (res?.text) {
                  setFinalTranscript(res.text);
                  onFinalRef.current?.(res.text);
                } else {
                  setError('Could not hear clearly. Please speak again or type.');
                }
              });
            };
            recorder.start();
            setIsListening(true);
          } catch {
            setError('Microphone access was blocked.');
            setIsListening(false);
          }
        })();
        return;
      }

      // Fallback: Browser Web Speech API
      const recognition = createRecognition({
        lang: language,
        continuous: false,
        interimResults: true,
        onResult: (result: STTResult) => {
          if (!isMountedRef.current) return;
          if (result.isFinal) {
            setFinalTranscript(result.transcript);
            setTranscript('');
            onFinalRef.current?.(result.transcript);
          } else {
            setTranscript(result.transcript);
          }
          setError(null);
        },
        onError: (err) => {
          if (!isMountedRef.current) return;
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
        },
      });

      if (recognition) {
        recognitionRef.current = recognition;
        startRecognition(recognition);
      }
    },
    [supported, elevenLabsSttReady, canMediaRecord, stopMediaRecorderOnly]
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
    setIsListening(false);
    setTranscript('');
  }, [stopMediaRecorderOnly]);

  const clearTranscript = useCallback(() => {
    setTranscript('');
    setFinalTranscript('');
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
