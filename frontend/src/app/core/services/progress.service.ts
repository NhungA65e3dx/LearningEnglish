import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { SubmitRoundResultPayload } from '../models/learning.models';

const STORAGE_KEY = 'toeic_match_progress_v2';

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly api = inject(ApiService);

  readonly bestScore = signal(0);
  readonly grade11Score = signal(0);
  readonly masteredIds = signal<Set<string>>(new Set());
  readonly weakIds = signal<Set<string>>(new Set());
  readonly totalToeicWords = signal(120);

  readonly masteredCount = computed(() => this.masteredIds().size);

  constructor() {
    this.loadLocal();
    this.syncFromBackend();
  }

  syncFromBackend(): void {
    this.api.getProgress().subscribe({
      next: (res) => {
        this.bestScore.set(res.bestScore);
        this.grade11Score.set(res.grade11Score);
        this.masteredIds.set(new Set(res.masteredIds));
        this.weakIds.set(new Set(res.weakIds));
        this.saveLocal();
      },
      error: () => {
        // Keep localStorage cache when backend is offline
      }
    });
  }

  recordRoundResult(payload: SubmitRoundResultPayload): void {
    if (payload.score > this.bestScore()) {
      this.bestScore.set(payload.score);
    }

    const nextMastered = new Set(this.masteredIds());
    const nextWeak = new Set(this.weakIds());

    for (const id of payload.masteredWordIds) {
      nextMastered.add(id);
      nextWeak.delete(id);
    }
    for (const id of payload.mistakeWordIds) {
      nextWeak.add(id);
    }

    this.masteredIds.set(nextMastered);
    this.weakIds.set(nextWeak);
    this.saveLocal();

    this.api.submitRoundResult(payload).subscribe({
      next: (res) => {
        this.bestScore.set(res.bestScore);
        this.masteredIds.set(new Set(res.masteredIds));
        this.weakIds.set(new Set(res.weakIds));
        this.saveLocal();
      },
      error: () => {}
    });
  }

  addGrade11Points(points: number): void {
    this.grade11Score.update((v) => v + points);
    this.saveLocal();

    this.api.addGrade11Score(points).subscribe({
      next: (res) => {
        this.grade11Score.set(res.grade11Score);
        this.saveLocal();
      },
      error: () => {}
    });
  }

  private loadLocal(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      this.bestScore.set(Number(parsed.bestScore) || 0);
      this.grade11Score.set(Number(parsed.grade11Score) || 0);
      this.masteredIds.set(new Set(Array.isArray(parsed.masteredIds) ? parsed.masteredIds : []));
      this.weakIds.set(new Set(Array.isArray(parsed.weakIds) ? parsed.weakIds : []));
    } catch {
      // ignore storage errors
    }
  }

  private saveLocal(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          bestScore: this.bestScore(),
          grade11Score: this.grade11Score(),
          masteredIds: Array.from(this.masteredIds()),
          weakIds: Array.from(this.weakIds())
        })
      );
    } catch {
      // ignore
    }
  }
}
