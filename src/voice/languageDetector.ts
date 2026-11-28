import type { Language } from '../types';

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

const BHOJPURI_MARKERS = [
  'राउर',
  'रउरा',
  'का बा',
  'बाटे',
  'बाड़ी',
  'हमनी',
  'ना बा',
  'भइल',
  'कइल',
  'raura',
  'hamni',
  'ka ba',
  'baate',
  'bhail',
  'kail',
  'gail ba',
];

const MAITHILI_MARKERS = [
  'अहां',
  'अछि',
  'छी',
  'छै',
  'गेल अछि',
  'नै अछि',
  'कएल',
  'ahan',
  'achhi',
  'chhi',
  'gel achhi',
];

const HINGLISH_MARKERS = [
  'hamare',
  'mere',
  'gaon',
  'sadak',
  'gaddhe',
  'gaddha',
  'pani',
  'paani',
  'kachra',
  'safai',
  'naali',
  'bijli',
  'kharab',
  'band',
  'nahi',
  'nahin',
  'samasya',
  'hai',
  'hain',
  'bahut',
  'toot',
  'jala',
  'chalu',
  'kripya',
  'haan',
  'ji',
];

/**
 * Predicts citizen language from browser preference (when text is empty)
 * or spoken/typed text across English, Hindi, Hinglish, Bhojpuri, and Maithili.
 */
export function predictLanguageFromText(
  text?: string,
  fallback: Language = 'en'
): { language: Language; confidence: 'high' | 'medium'; reason: string } {
  const raw = (text || '').trim();

  if (!raw) {
    if (typeof navigator !== 'undefined' && navigator.language) {
      const nav = navigator.language.toLowerCase();
      if (nav.startsWith('hi')) {
        return { language: 'hi', confidence: 'medium', reason: 'Browser locale (hi)' };
      }
      if (nav.startsWith('bho')) {
        return { language: 'bhojpuri', confidence: 'medium', reason: 'Browser locale (bho)' };
      }
      if (nav.startsWith('mai')) {
        return { language: 'maithili', confidence: 'medium', reason: 'Browser locale (mai)' };
      }
    }
    return { language: fallback, confidence: 'medium', reason: 'Default browser locale' };
  }

  const lower = raw.toLowerCase();

  if (MAITHILI_MARKERS.some((m) => lower.includes(m))) {
    return { language: 'maithili', confidence: 'high', reason: 'Detected Maithili phrasing' };
  }

  if (BHOJPURI_MARKERS.some((m) => lower.includes(m))) {
    return { language: 'bhojpuri', confidence: 'high', reason: 'Detected Bhojpuri phrasing' };
  }

  if (DEVANAGARI_REGEX.test(raw)) {
    return { language: 'hi', confidence: 'high', reason: 'Detected Devanagari Hindi script' };
  }

  const hinglishHits = HINGLISH_MARKERS.filter((w) =>
    new RegExp(`\\b${w}\\b`, 'i').test(lower)
  ).length;

  if (hinglishHits >= 1) {
    return { language: 'hinglish', confidence: 'high', reason: 'Detected Romanized Hinglish words' };
  }

  return { language: 'en', confidence: 'high', reason: 'Detected English text' };
}
