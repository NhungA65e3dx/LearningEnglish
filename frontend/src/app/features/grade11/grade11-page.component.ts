import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  G11QuizItem,
  G11ScrambleSentence,
  G11Unit,
  G11Vocab
} from '../../core/models/learning.models';
import { ApiService } from '../../core/services/api.service';
import { ProgressService } from '../../core/services/progress.service';
import { G11GrammarQuizComponent } from './components/g11-grammar-quiz/g11-grammar-quiz.component';
import { G11GrammarScrambleComponent } from './components/g11-grammar-scramble/g11-grammar-scramble.component';
import { G11VocabFlash3sComponent } from './components/g11-vocab-flash3s/g11-vocab-flash3s.component';
import { G11VocabTypingComponent } from './components/g11-vocab-typing/g11-vocab-typing.component';

@Component({
  selector: 'app-grade11-page',
  standalone: true,
  imports: [
    FormsModule,
    G11VocabFlash3sComponent,
    G11VocabTypingComponent,
    G11GrammarScrambleComponent,
    G11GrammarQuizComponent
  ],
  template: `
    <div class="g11-header-bar">
      <div class="g11-subtabs" role="tablist" aria-label="Mục học Lớp 11">
        <button
          type="button"
          class="g11-subtab"
          [class.active]="subtab() === 'vocab'"
          (click)="subtab.set('vocab')"
        >
          📘 Từ vựng Lớp 11
        </button>
        <button
          type="button"
          class="g11-subtab"
          [class.active]="subtab() === 'grammar'"
          (click)="subtab.set('grammar')"
        >
          🧩 Ngữ pháp Lớp 11
        </button>
      </div>

      <div class="g11-score-pill">
        <span>⭐ Điểm Lớp 11:</span>
        <strong>{{ progress.grade11Score() }}</strong>
      </div>
    </div>

    @if (subtab() === 'vocab') {
      <section class="controls-card">
        <div class="control-group" style="flex: 1.4 1 240px;">
          <label>Trò chơi từ vựng</label>
          <div class="segmented">
            <button
              type="button"
              class="seg-btn"
              [class.active]="vocabMode() === 'flash3s'"
              (click)="vocabMode.set('flash3s')"
            >
              ⏱️ Ghi nhớ 3s (8 cặp)
            </button>
            <button
              type="button"
              class="seg-btn"
              [class.active]="vocabMode() === 'typing'"
              (click)="vocabMode.set('typing')"
            >
              ⌨️ Gõ từ tiếng Anh
            </button>
          </div>
        </div>

        <div class="control-group">
          <label for="g11-vocab-topic">Unit theo SGK Lớp 11</label>
          <select id="g11-vocab-topic" [ngModel]="vocabTopic()" (ngModelChange)="vocabTopic.set($event)">
            <option value="all">Tất cả 10 Units</option>
            @for (u of units(); track u.key) {
              <option [value]="u.key">{{ u.icon }} {{ u.label }} ({{ u.viTitle }})</option>
            }
          </select>
        </div>

        <div class="control-group">
          <label for="g11-vocab-level">Mức độ</label>
          <select id="g11-vocab-level" [ngModel]="vocabLevel()" (ngModelChange)="vocabLevel.set($event)">
            <option value="all">Tất cả mức độ</option>
            <option value="basic">🌱 Lấy lại gốc (Cơ bản)</option>
            <option value="standard">📘 Chuẩn Lớp 11</option>
          </select>
        </div>

        <div class="control-actions">
          <button type="button" class="btn-primary" (click)="vocabRestart.set(vocabRestart() + 1)">
            ↻ Bắt đầu ván mới
          </button>
        </div>
      </section>

      @if (vocabMode() === 'flash3s') {
        <app-g11-vocab-flash3s
          [pool]="filteredVocab()"
          [level]="vocabLevel()"
          [restartSignal]="vocabRestart()"
          (scoreEarned)="progress.addGrade11Points($event)"
        />
      } @else {
        <app-g11-vocab-typing
          [pool]="filteredVocab()"
          [unitMap]="unitMap()"
          [restartSignal]="vocabRestart()"
          (scoreEarned)="progress.addGrade11Points($event)"
        />
      }
    } @else {
      <section class="controls-card">
        <div class="control-group" style="flex: 1.4 1 240px;">
          <label>Trò chơi ngữ pháp</label>
          <div class="segmented">
            <button
              type="button"
              class="seg-btn"
              [class.active]="grammarMode() === 'scramble'"
              (click)="grammarMode.set('scramble')"
            >
              🧱 Sắp xếp thẻ từ
            </button>
            <button
              type="button"
              class="seg-btn"
              [class.active]="grammarMode() === 'quiz'"
              (click)="grammarMode.set('quiz')"
            >
              ⚡ Chọn mảnh ghép
            </button>
          </div>
        </div>

        <div class="control-group">
          <label for="g11-grammar-topic">Unit &amp; Ngữ pháp SGK</label>
          <select id="g11-grammar-topic" [ngModel]="grammarTopic()" (ngModelChange)="grammarTopic.set($event)">
            <option value="all">Tất cả 10 Units</option>
            @for (u of units(); track u.key) {
              <option [value]="u.key">{{ u.icon }} {{ u.short }}: {{ u.grammarLabel }}</option>
            }
          </select>
        </div>

        <div class="control-group">
          <label for="g11-grammar-level">Mức độ</label>
          <select id="g11-grammar-level" [ngModel]="grammarLevel()" (ngModelChange)="grammarLevel.set($event)">
            <option value="all">Tất cả mức độ</option>
            <option value="basic">🌱 Lấy lại gốc (Cơ bản)</option>
            <option value="standard">📘 Chuẩn Lớp 11</option>
          </select>
        </div>

        <div class="control-actions">
          <button type="button" class="btn-primary" (click)="grammarRestart.set(grammarRestart() + 1)">
            ↻ Làm mới bộ câu
          </button>
        </div>
      </section>

      <section class="grammar-guide-card">
        @if (activeGuideUnit(); as guide) {
          <div class="guide-title">{{ guide.icon }} {{ guide.label }} — {{ guide.grammarLabel }}</div>
          <div class="guide-formula">{{ guide.formula }}</div>
          <div class="guide-tip">{{ guide.tip }}</div>
        } @else {
          <div class="guide-title">📚 Ngữ pháp theo chương trình Tiếng Anh Lớp 11 (10 Units)</div>
          <div class="guide-formula">Unit 1: Tenses • Unit 2: Modals • Unit 3: Linking Verbs • Unit 4: Gerunds • Unit 5: Participles</div>
          <div class="guide-tip">Chọn một Unit cụ thể ở trên để học đúng bài đang học trên lớp, hoặc luyện tổng hợp cả 10 Units.</div>
        }
      </section>

      @if (grammarMode() === 'scramble') {
        <app-g11-grammar-scramble
          [pool]="filteredScramble()"
          [unitMap]="unitMap()"
          [restartSignal]="grammarRestart()"
          (activeUnitChange)="currentQuestionUnit.set($event)"
          (scoreEarned)="progress.addGrade11Points($event)"
        />
      } @else {
        <app-g11-grammar-quiz
          [pool]="filteredQuiz()"
          [unitMap]="unitMap()"
          [restartSignal]="grammarRestart()"
          (activeUnitChange)="currentQuestionUnit.set($event)"
          (scoreEarned)="progress.addGrade11Points($event)"
        />
      }
    }
  `,
  styles: [`
    .g11-header-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }

    .g11-subtabs {
      display: flex;
      gap: 8px;
      background: var(--surface);
      padding: 4px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border);
    }

    .g11-subtab {
      border: none;
      background: transparent;
      padding: 8px 16px;
      border-radius: var(--radius-sm);
      font-weight: 700;
      font-size: 0.92rem;
      color: var(--text-muted);
      cursor: pointer;

      &.active {
        background: var(--primary);
        color: #fff;
      }
    }

    .g11-score-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 999px;
      background: var(--warning-soft);
      border: 1px solid #fde68a;
      font-size: 0.92rem;
    }

    .grammar-guide-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-left: 4px solid var(--primary);
      border-radius: var(--radius-md);
      padding: 14px 18px;
      margin-bottom: 16px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .guide-title {
      font-weight: 800;
      font-size: 0.96rem;
    }

    .guide-formula {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.86rem;
      background: var(--surface-muted);
      padding: 6px 10px;
      border-radius: 6px;
    }

    .guide-tip {
      font-size: 0.88rem;
      color: var(--text-muted);
    }
  `]
})
export class Grade11PageComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly progress = inject(ProgressService);

  readonly units = signal<G11Unit[]>([]);
  readonly allVocab = signal<G11Vocab[]>([]);
  readonly allScramble = signal<G11ScrambleSentence[]>([]);
  readonly allQuiz = signal<G11QuizItem[]>([]);

  readonly subtab = signal<'vocab' | 'grammar'>('vocab');
  readonly vocabMode = signal<'flash3s' | 'typing'>('flash3s');
  readonly vocabTopic = signal('all');
  readonly vocabLevel = signal('all');
  readonly vocabRestart = signal(0);

  readonly grammarMode = signal<'scramble' | 'quiz'>('scramble');
  readonly grammarTopic = signal('all');
  readonly grammarLevel = signal('all');
  readonly grammarRestart = signal(0);
  readonly currentQuestionUnit = signal<string | null>(null);

  readonly unitMap = computed(() => {
    const map = new Map<string, G11Unit>();
    for (const u of this.units()) map.set(u.key, u);
    return map;
  });

  readonly activeGuideUnit = computed(() => {
    const key = this.grammarTopic() !== 'all' ? this.grammarTopic() : this.currentQuestionUnit();
    return key ? this.unitMap().get(key) : undefined;
  });

  readonly filteredVocab = computed(() => {
    const topic = this.vocabTopic();
    const level = this.vocabLevel();
    const all = this.allVocab();
    let pool = all.filter(
      (w) => (topic === 'all' || w.unit === topic) && (level === 'all' || (w.level || 'standard') === level)
    );
    if (pool.length < 8 && topic !== 'all') {
      const sameUnit = all.filter((w) => w.unit === topic);
      const ids = new Set(pool.map((w) => w.id));
      pool = pool.concat(sameUnit.filter((w) => !ids.has(w.id)));
    }
    return pool.length > 0 ? pool : all;
  });

  readonly filteredScramble = computed(() => {
    const topic = this.grammarTopic();
    const level = this.grammarLevel();
    const all = this.allScramble();
    const pool = all.filter(
      (s) => (topic === 'all' || s.unit === topic) && (level === 'all' || (s.level || 'standard') === level)
    );
    return pool.length > 0 ? pool : all;
  });

  readonly filteredQuiz = computed(() => {
    const topic = this.grammarTopic();
    const level = this.grammarLevel();
    const all = this.allQuiz();
    const pool = all.filter(
      (q) => (topic === 'all' || q.unit === topic) && (level === 'all' || (q.level || 'standard') === level)
    );
    return pool.length > 0 ? pool : all;
  });

  ngOnInit(): void {
    this.api.getG11Units().subscribe((u) => this.units.set(u));
    this.api.getG11Vocab().subscribe((v) => this.allVocab.set(v));
    this.api.getG11Scramble().subscribe((s) => this.allScramble.set(s));
    this.api.getG11Quiz().subscribe((q) => this.allQuiz.set(q));
  }
}
