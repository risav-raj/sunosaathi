import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getVoiceAvailability,
  selectBestVoice,
  speak,
  stopSpeaking,
} from '../src/voice/ttsService';
import {
  getRecognitionLanguageCode,
  getRecognitionLanguageNote,
  isSpeechRecognitionSupported,
} from '../src/voice/speechRecognitionService';
import { predictLanguageFromText } from '../src/voice/languageDetector';

describe('TTS and STT browser service behavior', () => {
  const mockVoices = [
    { name: 'Google Hindi', lang: 'hi-IN' } as SpeechSynthesisVoice,
    { name: 'Microsoft Ravi', lang: 'en-IN' } as SpeechSynthesisVoice,
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('reports honest voice availability for Hindi, English, Hinglish, Bhojpuri, and Maithili', () => {
    const hiInfo = getVoiceAvailability('hi', mockVoices);
    expect(hiInfo.nativeVoiceAvailable).toBe(true);

    const enInfo = getVoiceAvailability('en', mockVoices);
    expect(enInfo.nativeVoiceAvailable).toBe(true);

    const bhoInfo = getVoiceAvailability('bhojpuri', mockVoices);
    expect(bhoInfo.nativeVoiceAvailable).toBe(false);
    expect(bhoInfo.usingFallback).toBe(true);
    expect(bhoInfo.message.toLowerCase()).toContain('fallback');

    const maiInfo = getVoiceAvailability('maithili', mockVoices);
    expect(maiInfo.nativeVoiceAvailable).toBe(false);
    expect(maiInfo.usingFallback).toBe(true);
  });

  it('selects matching hi-IN and en-IN voices cleanly', () => {
    expect(selectBestVoice('hi', null, mockVoices)?.lang).toBe('hi-IN');
    expect(selectBestVoice('en', null, mockVoices)?.lang).toBe('en-IN');
  });

  it('maps STT languages and provides honest notes for regional languages', () => {
    expect(getRecognitionLanguageCode('hi')).toBe('hi-IN');
    expect(getRecognitionLanguageCode('en')).toBe('en-IN');
    expect(getRecognitionLanguageCode('bhojpuri')).toBe('hi-IN');
    expect(getRecognitionLanguageNote('maithili')).toContain('hi-IN');
    expect(typeof isSpeechRecognitionSupported()).toBe('boolean');
  });

  it('handles speechSynthesis speak and stop cleanly when mocked', async () => {
    const speakMock = vi.fn((utterance: SpeechSynthesisUtterance) => {
      utterance.onstart?.(new Event('start') as SpeechSynthesisEvent);
      utterance.onend?.(new Event('end') as SpeechSynthesisEvent);
    });
    const cancelMock = vi.fn();

    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => mockVoices,
        speak: speakMock,
        cancel: cancelMock,
        pause: vi.fn(),
        resume: vi.fn(),
        speaking: false,
        pending: false,
        paused: false,
        addEventListener: vi.fn(),
      },
    });

    // Mock global SpeechSynthesisUtterance for jsdom
    (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = class {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      volume = 1;
      voice: SpeechSynthesisVoice | null = null;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    };

    const onEnd = vi.fn();
    await speak({ text: 'Namaste', lang: 'hi', onEnd });
    expect(speakMock).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);

    expect(() => stopSpeaking()).not.toThrow();
  });

  it('automatically predicts Hindi, Hinglish, Bhojpuri, Maithili, and English text', () => {
    expect(predictLanguageFromText('There is a broken streetlight near school').language).toBe('en');
    expect(predictLanguageFromText('मेरे इलाके में सड़क टूट गई है').language).toBe('hi');
    expect(predictLanguageFromText('Hamare gaon ki sadak mein bada gaddha hai').language).toBe('hinglish');
    expect(predictLanguageFromText('रउरा गली में स्ट्रीट लाइट खराब बाटे').language).toBe('bhojpuri');
    expect(predictLanguageFromText('अहांक गाम में सड़क टूटल अछि').language).toBe('maithili');
  });
});
