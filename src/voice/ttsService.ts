import type { Language, TTSOptions, VoiceAvailabilityInfo } from './voiceTypes';

const PRIMARY_LANG_CODES: Record<Language, string> = {
  hi: 'hi-IN',
  en: 'en-IN',
  hinglish: 'hi-IN',
  bhojpuri: 'bho-IN',
  maithili: 'mai-IN',
};

const FALLBACK_LANG_CODES: Record<Language, string[]> = {
  hi: ['hi-IN', 'hi'],
  en: ['en-IN', 'en-GB', 'en-US', 'en'],
  hinglish: ['hi-IN', 'en-IN', 'hi', 'en'],
  bhojpuri: ['bho-IN', 'hi-IN', 'hi'],
  maithili: ['mai-IN', 'hi-IN', 'hi'],
};

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesReady = false;

export function isTTSSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!isTTSSupported()) {
    return Promise.resolve([]);
  }

  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    const current = synth.getVoices();
    if (current.length > 0) {
      cachedVoices = current;
      voicesReady = true;
      resolve(current);
      return;
    }

    let settled = false;
    const finish = (list: SpeechSynthesisVoice[]) => {
      if (settled) return;
      settled = true;
      cachedVoices = list;
      voicesReady = true;
      resolve(list);
    };

    const handleChanged = () => {
      const loaded = synth.getVoices();
      if (loaded.length > 0) {
        finish(loaded);
      }
    };

    synth.addEventListener?.('voiceschanged', handleChanged);
    synth.onvoiceschanged = handleChanged;

    setTimeout(() => {
      finish(synth.getVoices());
    }, 800);
  });
}

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isTTSSupported()) return [];
  const live = window.speechSynthesis.getVoices();
  if (live.length > 0) {
    cachedVoices = live;
  }
  return cachedVoices;
}

export async function ensureVoicesLoaded(): Promise<SpeechSynthesisVoice[]> {
  if (voicesReady && cachedVoices.length > 0) {
    return cachedVoices;
  }
  return loadVoices();
}

export function selectBestVoice(
  lang: Language,
  preferredVoice?: SpeechSynthesisVoice | null,
  availableList?: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const list = availableList || getAvailableVoices();
  if (preferredVoice && list.some((v) => v.name === preferredVoice.name)) {
    return preferredVoice;
  }

  const isSoftPreferred = (v: SpeechSynthesisVoice) =>
    /(neerja|swara|heera|kalpana|aira|aria|zira|samantha|natural|google|female)/i.test(v.name);

  const codes = FALLBACK_LANG_CODES[lang] || ['hi-IN', 'en-IN'];
  for (const code of codes) {
    const exactMatches = list.filter((v) => v.lang.toLowerCase() === code.toLowerCase());
    const softExact = exactMatches.find(isSoftPreferred) || exactMatches[0];
    if (softExact) return softExact;

    const prefixMatches = list.filter((v) =>
      v.lang.toLowerCase().startsWith(code.split('-')[0].toLowerCase())
    );
    const softPrefix = prefixMatches.find(isSoftPreferred) || prefixMatches[0];
    if (softPrefix) return softPrefix;
  }

  return list.find(isSoftPreferred) || list[0] || null;
}

export function getVoiceAvailability(
  lang: Language,
  availableList?: SpeechSynthesisVoice[]
): VoiceAvailabilityInfo {
  if (!isTTSSupported() && !availableList) {
    return {
      ttsSupported: false,
      nativeVoiceAvailable: false,
      usingFallback: false,
      message: 'Text-to-Speech is not supported in this browser. Responses are shown as text.',
    };
  }

  const list = availableList || getAvailableVoices();
  const primaryPrefix = PRIMARY_LANG_CODES[lang].split('-')[0].toLowerCase();
  const hasNative = list.some((v) => v.lang.toLowerCase().startsWith(primaryPrefix));

  if (lang === 'bhojpuri' || lang === 'maithili') {
    if (hasNative) {
      return {
        ttsSupported: true,
        nativeVoiceAvailable: true,
        usingFallback: false,
        message: `Compatible ${lang} voice detected on this device.`,
      };
    }
    const hasHindi = list.some((v) => v.lang.toLowerCase().startsWith('hi'));
    return {
      ttsSupported: true,
      nativeVoiceAvailable: false,
      usingFallback: true,
      message: hasHindi
        ? `Dedicated ${lang} speech voice is not installed on this device; using Hindi (hi-IN) voice fallback.`
        : `Dedicated ${lang} or Hindi speech voice is unavailable on this device; using default browser voice.`,
    };
  }

  if (lang === 'hinglish') {
    const hasHindiOrEnIn = list.some((v) => {
      const l = v.lang.toLowerCase();
      return l.startsWith('hi') || l === 'en-in';
    });
    return {
      ttsSupported: true,
      nativeVoiceAvailable: hasHindiOrEnIn,
      usingFallback: !hasHindiOrEnIn,
      message: hasHindiOrEnIn
        ? 'Using Hindi / Indian English speech voice for Hinglish.'
        : 'Hindi / Indian English voice unavailable on this device; using default browser voice.',
    };
  }

  return {
    ttsSupported: true,
    nativeVoiceAvailable: hasNative,
    usingFallback: !hasNative,
    message: hasNative
      ? `Compatible ${PRIMARY_LANG_CODES[lang]} voice active.`
      : `No ${PRIMARY_LANG_CODES[lang]} voice found on this device; using browser fallback voice.`,
  };
}

let activeUtteranceId = 0;

export async function speak(options: TTSOptions): Promise<void> {
  if (!isTTSSupported()) {
    options.onError?.('Speech synthesis not supported in this browser.');
    return;
  }

  const voices = await ensureVoicesLoaded();
  const synth = window.speechSynthesis;

  // Cancel any existing speech to avoid overlap cleanly (short pause avoids Chromium speak() race)
  if (synth.speaking || synth.pending) {
    synth.cancel();
    await new Promise((r) => setTimeout(r, 55));
  }
  if (synth.paused) {
    synth.resume();
  }

  const currentId = ++activeUtteranceId;
  const utterance = new SpeechSynthesisUtterance(options.text);
  const voice = selectBestVoice(options.lang, options.voice, voices);

  utterance.lang = voice?.lang || (options.lang === 'en' ? 'en-IN' : 'hi-IN');
  utterance.rate = options.rate ?? 1.0;
  utterance.pitch = options.pitch ?? 1.0;
  utterance.volume = options.volume ?? 1.0;
  if (voice) {
    utterance.voice = voice;
  }

  return new Promise((resolve) => {
    utterance.onstart = () => {
      if (currentId === activeUtteranceId) {
        options.onStart?.();
      }
    };

    utterance.onend = () => {
      if (currentId === activeUtteranceId) {
        options.onEnd?.();
      }
      resolve();
    };

    utterance.onerror = (event) => {
      // Canceled/interrupted occurs normally when user stops or replays speech
      if (event.error !== 'canceled' && event.error !== 'interrupted') {
        options.onError?.(`Speech playback error: ${event.error}`);
      } else {
        options.onEnd?.();
      }
      resolve();
    };

    synth.speak(utterance);
  });
}

export function stopSpeaking(): void {
  activeUtteranceId++;
  if (!isTTSSupported()) return;
  const synth = window.speechSynthesis;
  if (synth.speaking || synth.pending) {
    synth.cancel();
  }
}

export function pauseSpeaking(): void {
  if (!isTTSSupported()) return;
  const synth = window.speechSynthesis;
  if (synth.speaking && !synth.paused) {
    synth.pause();
  }
}

export function resumeSpeaking(): void {
  if (!isTTSSupported()) return;
  const synth = window.speechSynthesis;
  if (synth.paused) {
    synth.resume();
  }
}

export function isSpeakingNow(): boolean {
  return isTTSSupported() && window.speechSynthesis.speaking;
}

export function isPausedNow(): boolean {
  return isTTSSupported() && window.speechSynthesis.paused;
}
