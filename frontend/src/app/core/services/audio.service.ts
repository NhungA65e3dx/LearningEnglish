import { Injectable, signal } from '@angular/core';

export type SfxType = 'match' | 'error' | 'win';

interface DictionaryPhonetic {
  audio?: string;
}

interface DictionaryEntry {
  phonetics?: DictionaryPhonetic[];
}

const SINGLE_WORD_REGEX = /^[a-zA-Z]+(?:[-'][a-zA-Z]+)*$/;
const DICT_API_BASE = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
const DICT_FETCH_TIMEOUT_MS = 2000;

const AVOID_VOICE_PATTERNS = [
  'albert', 'bad news', 'bahh', 'bells', 'boing', 'bubbles', 'cellos',
  'eddy', 'flo', 'fred', 'good news', 'grandma', 'grandpa', 'jester',
  'junior', 'kathy', 'organ', 'ralph', 'reed', 'rocko', 'sandy',
  'shelley', 'superstar', 'trinoids', 'whisper', 'wobble', 'zarvox', 'espeak',
];

@Injectable({ providedIn: 'root' })
export class AudioService {
  readonly autoSpeech = signal(true);
  readonly sfxEnabled = signal(true);

  private audioCtx: AudioContext | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private preferredVoice: SpeechSynthesisVoice | null = null;

  private readonly dictAudioCache = new Map<string, string | null>();
  private readonly inflightLookups = new Map<string, Promise<string | null>>();

  private speechRequestId = 0;
  private lastSpokenRequestId = 0;
  private speakTimer: ReturnType<typeof setTimeout> | null = null;
  private sfxBusyUntil = 0;

  constructor() {
    this.initVoices();
  }

  toggleAutoSpeech(): void {
    this.autoSpeech.update((v) => !v);
  }

  toggleSfx(): void {
    this.sfxEnabled.update((v) => !v);
  }

  stopSpeech(): void {
    this.speechRequestId++;
    if (this.speakTimer) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    if (this.currentAudio) {
      this.currentAudio.onended = null;
      this.currentAudio.onerror = null;
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech synthesis errors
      }
    }
    this.currentUtterance = null;
  }

  speakWord(text: string): void {
    if (typeof window === 'undefined') return;
    const cleaned = text.trim();
    if (!cleaned) return;

    this.stopSpeech();
    const requestId = this.speechRequestId;

    const lookupWord = this.extractSingleWord(cleaned);
    const delayMs = Math.max(0, this.sfxBusyUntil - Date.now());

    if (lookupWord) {
      void this.speakWithDictionaryThenFallback(lookupWord, cleaned, requestId, delayMs);
    } else {
      this.scheduleWebSpeech(cleaned, requestId, delayMs);
    }
  }

  private async speakWithDictionaryThenFallback(
    lookupWord: string,
    originalText: string,
    requestId: number,
    delayMs: number,
  ): Promise<void> {
    const startedAt = Date.now();
    const audioUrl = await this.lookupDictionaryAudio(lookupWord);

    if (requestId !== this.speechRequestId) return;

    const remainingDelay = Math.max(0, delayMs - (Date.now() - startedAt));

    if (audioUrl) {
      this.scheduleAudioPlayback(audioUrl, originalText, requestId, remainingDelay);
    } else {
      this.scheduleWebSpeech(originalText, requestId, remainingDelay);
    }
  }

  private extractSingleWord(text: string): string | null {
    const stripped = text.replace(/^[("'“‘]+|[.,!?;:)"'”’]+$/g, '').trim();
    if (!stripped || !SINGLE_WORD_REGEX.test(stripped)) {
      return null;
    }
    return stripped.toLowerCase();
  }

  private lookupDictionaryAudio(word: string): Promise<string | null> {
    if (this.dictAudioCache.has(word)) {
      return Promise.resolve(this.dictAudioCache.get(word) ?? null);
    }

    const existing = this.inflightLookups.get(word);
    if (existing) {
      return existing;
    }

    const promise = this.fetchDictionaryAudioUrl(word)
      .then((result) => {
        if (result.cacheable) {
          this.dictAudioCache.set(word, result.url);
        }
        return result.url;
      })
      .catch(() => null)
      .finally(() => {
        this.inflightLookups.delete(word);
      });

    this.inflightLookups.set(word, promise);
    return promise;
  }

  private async fetchDictionaryAudioUrl(
    word: string,
  ): Promise<{ url: string | null; cacheable: boolean }> {
    if (typeof fetch === 'undefined') return { url: null, cacheable: false };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), DICT_FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(`${DICT_API_BASE}${encodeURIComponent(word)}`, {
        signal: controller.signal,
      });

      if (response.status === 404) {
        return { url: null, cacheable: true };
      }
      if (!response.ok) {
        return { url: null, cacheable: false };
      }

      const entries = (await response.json()) as DictionaryEntry[];
      if (!Array.isArray(entries)) {
        return { url: null, cacheable: true };
      }

      const urls: string[] = [];
      for (const entry of entries) {
        if (!Array.isArray(entry.phonetics)) continue;
        for (const phonetic of entry.phonetics) {
          const raw = phonetic.audio?.trim();
          if (!raw) continue;
          const normalized = raw.startsWith('//') ? `https:${raw}` : raw;
          if (!urls.includes(normalized)) {
            urls.push(normalized);
          }
        }
      }

      if (urls.length === 0) {
        return { url: null, cacheable: true };
      }

      const bestUrl =
        urls.find((u) => /-us\.mp3$/i.test(u) || /\/us\//i.test(u)) ??
        urls.find((u) => /-uk\.mp3$/i.test(u) || /\/uk\//i.test(u)) ??
        urls[0] ??
        null;

      return { url: bestUrl, cacheable: true };
    } catch {
      return { url: null, cacheable: false };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private scheduleAudioPlayback(
    url: string,
    fallbackText: string,
    requestId: number,
    delayMs: number,
  ): void {
    const play = () => {
      if (requestId !== this.speechRequestId) return;

      const audio = new Audio(url);
      audio.preload = 'auto';
      audio.loop = false;
      this.currentAudio = audio;

      let fallbackTriggered = false;
      const triggerFallbackOnce = () => {
        if (fallbackTriggered || requestId !== this.speechRequestId) return;
        fallbackTriggered = true;
        audio.onended = null;
        audio.onerror = null;
        if (this.currentAudio === audio) {
          this.currentAudio = null;
        }
        this.speakWithWebSpeech(fallbackText, requestId);
      };

      audio.onended = () => {
        audio.onended = null;
        audio.onerror = null;
        if (this.currentAudio === audio) {
          this.currentAudio = null;
        }
      };

      audio.onerror = () => triggerFallbackOnce();

      audio.play().catch(() => triggerFallbackOnce());
    };

    if (delayMs > 0) {
      this.speakTimer = setTimeout(() => {
        this.speakTimer = null;
        play();
      }, delayMs);
    } else {
      play();
    }
  }

  private scheduleWebSpeech(text: string, requestId: number, delayMs: number): void {
    // Small minimum delay (30ms) prevents Chrome/macOS audio clipping right after speechSynthesis.cancel()
    const effectiveDelay = Math.max(30, delayMs);
    this.speakTimer = setTimeout(() => {
      this.speakTimer = null;
      this.speakWithWebSpeech(text, requestId);
    }, effectiveDelay);
  }

  private speakWithWebSpeech(text: string, requestId: number): void {
    if (requestId !== this.speechRequestId || this.lastSpokenRequestId === requestId) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.lastSpokenRequestId = requestId;

    try {
      if (!this.preferredVoice) {
        this.selectBestVoice();
      }

      const utter = new SpeechSynthesisUtterance(text);
      if (this.preferredVoice) {
        utter.voice = this.preferredVoice;
        utter.lang = this.preferredVoice.lang;
      } else {
        utter.lang = 'en-US';
      }
      utter.rate = 1.0;
      utter.pitch = 1.0;
      utter.volume = 1.0;

      // Retain reference until finished to avoid Chrome GC cutting off long utterances
      this.currentUtterance = utter;
      utter.onend = () => {
        if (this.currentUtterance === utter) {
          this.currentUtterance = null;
        }
      };
      utter.onerror = () => {
        if (this.currentUtterance === utter) {
          this.currentUtterance = null;
        }
      };

      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors
    }
  }

  private initVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    this.selectBestVoice();
    const synth = window.speechSynthesis;
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', () => this.selectBestVoice());
    } else {
      synth.onvoiceschanged = () => this.selectBestVoice();
    }
  }

  private selectBestVoice(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;

    const englishVoices = voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
    if (!englishVoices.length) return;

    let best: SpeechSynthesisVoice | null = null;
    let bestScore = -Infinity;

    for (const voice of englishVoices) {
      const score = this.scoreVoice(voice);
      if (score > bestScore) {
        bestScore = score;
        best = voice;
      }
    }

    this.preferredVoice = best;
  }

  private scoreVoice(voice: SpeechSynthesisVoice): number {
    const name = voice.name.toLowerCase();
    const lang = voice.lang.toLowerCase();

    if (AVOID_VOICE_PATTERNS.some((p) => name.includes(p))) {
      return -100;
    }

    let score = 0;

    // Prefer US English, then UK English, then other English accents
    if (lang === 'en-us' || lang === 'en_us') score += 30;
    else if (lang === 'en-gb' || lang === 'en_gb') score += 20;
    else score += 10;

    // Strongly prefer neural / natural / enhanced voices
    if (name.includes('natural') || name.includes('neural')) score += 60;
    if (name.includes('google us english')) score += 55;
    else if (name.includes('google uk english')) score += 45;
    else if (name.includes('google')) score += 35;

    if (name.includes('enhanced') || name.includes('premium') || name.includes('siri')) {
      score += 40;
    }

    // Well-known clean system voices on macOS / Windows
    if (
      name.includes('aria') ||
      name.includes('jenny') ||
      name.includes('guy') ||
      name.includes('ava') ||
      name.includes('samantha') ||
      name.includes('alex') ||
      name.includes('daniel')
    ) {
      score += 20;
    }

    // Prefer local service slightly when scores are otherwise tied for lower latency
    if (voice.localService) score += 2;

    return score;
  }

  playSfx(type: SfxType): void {
    if (!this.sfxEnabled() || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    // Mark brief window so speech doesn't overlap with SFX tone
    const sfxDurationMs = type === 'win' ? 420 : 200;
    this.sfxBusyUntil = Math.max(this.sfxBusyUntil, Date.now() + sfxDurationMs);

    const playTone = (freq: number, start: number, duration: number, wave: OscillatorType = 'sine', gainPeak = 0.12) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    };

    if (type === 'match') {
      playTone(523.25, 0, 0.14, 'triangle', 0.12);
      playTone(659.25, 0.08, 0.18, 'triangle', 0.12);
    } else if (type === 'error') {
      playTone(220, 0, 0.15, 'sawtooth', 0.07);
      playTone(185, 0.1, 0.18, 'sawtooth', 0.07);
    } else if (type === 'win') {
      playTone(523.25, 0, 0.14, 'triangle', 0.13);
      playTone(659.25, 0.1, 0.14, 'triangle', 0.13);
      playTone(783.99, 0.2, 0.16, 'triangle', 0.13);
      playTone(1046.5, 0.32, 0.32, 'triangle', 0.15);
    }
  }
}
