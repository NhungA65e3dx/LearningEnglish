import { Injectable, signal } from '@angular/core';

export type SfxType = 'match' | 'error' | 'win';

@Injectable({ providedIn: 'root' })
export class AudioService {
  readonly autoSpeech = signal(true);
  readonly sfxEnabled = signal(true);

  private audioCtx: AudioContext | null = null;

  toggleAutoSpeech(): void {
    this.autoSpeech.update((v) => !v);
  }

  toggleSfx(): void {
    this.sfxEnabled.update((v) => !v);
  }

  speakWord(text: string): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.94;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors
    }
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
