import type { Language, SpeechRecognitionOptions } from './voiceTypes';

const STT_LANGUAGE_MAP: Record<Language, string> = {
  hi: 'hi-IN',
  en: 'en-IN',
  hinglish: 'hi-IN',
  bhojpuri: 'hi-IN', // Web Speech API widely lacks bho-IN; hi-IN is closest compatible Devanagari recognition
  maithili: 'hi-IN', // Web Speech API widely lacks mai-IN; hi-IN is closest compatible Devanagari recognition
};

const ERROR_MESSAGES: Record<string, string> = {
  'no-speech': 'No speech detected. Please tap the mic and speak clearly.',
  'audio-capture': 'Microphone not found or busy. Please check your device settings.',
  'not-allowed': 'Microphone permission denied. Please allow microphone access in your browser.',
  network: 'Speech recognition requires an active internet connection in this browser.',
  'service-not-allowed': 'Speech recognition service is blocked by the browser.',
  'language-not-supported': 'Selected speech language is not supported on this browser.',
  aborted: '',
};

export interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: BrowserSpeechRecognition, ev: Event) => void) | null;
  onend: ((this: BrowserSpeechRecognition, ev: Event) => void) | null;
  onresult: ((this: BrowserSpeechRecognition, ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((this: BrowserSpeechRecognition, ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
}

interface BrowserSpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface BrowserSpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

function getSpeechRecognitionConstructor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

let activeRecognition: BrowserSpeechRecognition | null = null;

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export function getRecognitionLanguageCode(lang: Language): string {
  return STT_LANGUAGE_MAP[lang] || 'hi-IN';
}

export function getRecognitionLanguageNote(lang: Language): string {
  if (lang === 'bhojpuri' || lang === 'maithili') {
    return `Browser speech recognition uses Hindi (hi-IN) engine as best available compatibility for ${lang}. Typing is always available.`;
  }
  if (lang === 'hinglish') {
    return 'Using Hindi (hi-IN) recognition mode for Hinglish speech. You can switch to English (en-IN) or type anytime.';
  }
  return `Speech recognition language: ${STT_LANGUAGE_MAP[lang]}`;
}

export function createRecognition(
  options: SpeechRecognitionOptions
): BrowserSpeechRecognition | null {
  const Constructor = getSpeechRecognitionConstructor();
  if (!Constructor) {
    options.onError?.({
      error: 'not-supported',
      message: 'Speech recognition is not supported in this browser. Please type your response.',
    });
    return null;
  }

  if (activeRecognition) {
    try {
      activeRecognition.abort();
    } catch {
      // Ignore abort cleanup error
    }
    activeRecognition = null;
  }

  const recognition = new Constructor();
  recognition.continuous = options.continuous ?? false;
  recognition.interimResults = options.interimResults ?? true;
  recognition.lang = getRecognitionLanguageCode(options.lang);
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    options.onStart?.();
  };

  recognition.onend = () => {
    if (activeRecognition === recognition) {
      activeRecognition = null;
    }
    options.onEnd?.();
  };

  recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
    let finalText = '';
    let interimText = '';
    let confidence: number | undefined;

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      const text = res[0]?.transcript || '';
      confidence = res[0]?.confidence;
      if (res.isFinal) {
        finalText += text;
      } else {
        interimText += text;
      }
    }

    if (finalText) {
      options.onResult?.({ transcript: finalText.trim(), isFinal: true, confidence });
    } else if (interimText) {
      options.onResult?.({ transcript: interimText.trim(), isFinal: false, confidence });
    }
  };

  recognition.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
    const mapped = ERROR_MESSAGES[event.error];
    if (mapped === '') return; // Ignore intentional abort
    options.onError?.({
      error: event.error,
      message: mapped || `Speech recognition error: ${event.error}`,
    });
  };

  activeRecognition = recognition;
  return recognition;
}

export function startRecognition(recognition: BrowserSpeechRecognition | null): void {
  if (!recognition) return;
  try {
    recognition.start();
  } catch (err) {
    console.warn('Recognition start notice:', err);
  }
}

export function stopRecognition(recognition: BrowserSpeechRecognition | null): void {
  if (!recognition) return;
  try {
    recognition.stop();
  } catch {
    // Ignore if already stopped
  }
}

export function abortRecognition(recognition: BrowserSpeechRecognition | null): void {
  if (!recognition) return;
  try {
    recognition.abort();
  } catch {
    // Ignore if already aborted
  }
}
