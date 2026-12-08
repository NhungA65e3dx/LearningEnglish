import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToeicTopic, ToeicWord, VocabStatusFilter } from '../../core/models/learning.models';
import { ApiService } from '../../core/services/api.service';
import { AudioService } from '../../core/services/audio.service';
import { ProgressService } from '../../core/services/progress.service';
import { VocabCardComponent } from './components/vocab-card/vocab-card.component';

@Component({
  selector: 'app-vocab-bank-page',
  standalone: true,
  imports: [FormsModule, VocabCardComponent],
  template: `
    <section class="vocab-toolbar">
      <div class="search-box">
        <span aria-hidden="true">🔍</span>
        <input
          type="search"
          [ngModel]="search()"
          (ngModelChange)="search.set($event)"
          placeholder="Tìm từ tiếng Anh, nghĩa tiếng Việt hoặc ví dụ..."
        />
      </div>

      <select [ngModel]="topicFilter()" (ngModelChange)="topicFilter.set($event)" aria-label="Lọc theo chủ đề">
        <option value="all">Tất cả chủ đề</option>
        @for (t of topics(); track t.key) {
          <option [value]="t.key">{{ t.icon }} {{ t.label }}</option>
        }
      </select>

      <select [ngModel]="levelFilter()" (ngModelChange)="levelFilter.set($event)" aria-label="Lọc theo trình độ">
        <option value="all">Mọi trình độ</option>
        <option value="450+">450+</option>
        <option value="600+">600+</option>
        <option value="750+">750+</option>
      </select>

      <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)" aria-label="Lọc theo trạng thái">
        <option value="all">Mọi trạng thái</option>
        <option value="mastered">Đã thuộc</option>
        <option value="weak">Hay sai (Cần ôn)</option>
        <option value="unseen">Chưa học</option>
      </select>

      <button type="button" class="btn-secondary" (click)="practiceWeak()">
        🎯 Luyện từ hay sai
      </button>
    </section>

    <div class="vocab-meta">Hiển thị {{ filteredWords().length }} / {{ words().length }} từ</div>

    <section class="vocab-grid">
      @for (word of filteredWords(); track word.id) {
        <app-vocab-card
          [word]="word"
          [topic]="topicMap().get(word.topic)"
          [isMastered]="progress.masteredIds().has(word.id)"
          [isWeak]="progress.weakIds().has(word.id)"
          (speak)="audio.speakWord($event)"
        />
      }
    </section>
  `,
  styles: [`
    .vocab-toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 14px;
      margin-bottom: 12px;
      box-shadow: var(--shadow-sm);

      select {
        padding: 9px 12px;
        border-radius: var(--radius-sm);
        border: 1px solid var(--border);
        background: var(--surface);
        font-size: 0.9rem;
        flex: 1 1 150px;
      }
    }

    .search-box {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 2 1 240px;
      padding: 0 12px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface-muted);

      input {
        width: 100%;
        border: none;
        background: transparent;
        padding: 9px 0;
        outline: none;
        font-size: 0.92rem;
      }
    }

    .vocab-meta {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--text-muted);
      margin-bottom: 12px;
    }

    .vocab-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;

      @media (max-width: 960px) {
        grid-template-columns: repeat(2, 1fr);
      }

      @media (max-width: 600px) {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class VocabBankPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  readonly audio = inject(AudioService);
  readonly progress = inject(ProgressService);

  readonly topics = signal<ToeicTopic[]>([]);
  readonly words = signal<ToeicWord[]>([]);

  readonly search = signal('');
  readonly topicFilter = signal('all');
  readonly levelFilter = signal('all');
  readonly statusFilter = signal<VocabStatusFilter>('all');

  readonly topicMap = computed(() => {
    const map = new Map<string, ToeicTopic>();
    for (const t of this.topics()) map.set(t.key, t);
    return map;
  });

  readonly filteredWords = computed(() => {
    const q = this.search().trim().toLowerCase();
    const topic = this.topicFilter();
    const level = this.levelFilter();
    const status = this.statusFilter();
    const mastered = this.progress.masteredIds();
    const weak = this.progress.weakIds();

    return this.words().filter((w) => {
      if (topic !== 'all' && w.topic !== topic) return false;
      if (level !== 'all' && w.level !== level) return false;
      if (status === 'mastered' && !mastered.has(w.id)) return false;
      if (status === 'weak' && !weak.has(w.id)) return false;
      if (status === 'unseen' && (mastered.has(w.id) || weak.has(w.id))) return false;
      if (q) {
        const hay = `${w.en} ${w.vi} ${w.example}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  ngOnInit(): void {
    this.api.getToeicTopics().subscribe((t) => this.topics.set(t));
    this.api.getToeicWords().subscribe((w) => this.words.set(w));
  }

  practiceWeak(): void {
    this.router.navigate(['/play'], { queryParams: { weak: '1' } });
  }
}
