import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  G11QuizItem,
  G11ScrambleSentence,
  G11Unit,
  G11Vocab,
  ProgressResponse,
  SubmitRoundResultPayload,
  ToeicTopic,
  ToeicWord
} from '../models/learning.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getToeicTopics(): Observable<ToeicTopic[]> {
    return this.http.get<ToeicTopic[]>(`${this.baseUrl}/toeic/topics`).pipe(
      catchError(() =>
        this.http.get<Record<string, { label: string; icon: string }>>('assets/data/toeic-topics.json').pipe(
          map((dict) => Object.entries(dict).map(([key, v]) => ({ key, label: v.label, icon: v.icon })))
        )
      )
    );
  }

  getToeicWords(): Observable<ToeicWord[]> {
    return this.http.get<ToeicWord[]>(`${this.baseUrl}/toeic/words`).pipe(
      catchError(() => this.http.get<ToeicWord[]>('assets/data/toeic-vocab.json'))
    );
  }

  getG11Units(): Observable<G11Unit[]> {
    return this.http.get<G11Unit[]>(`${this.baseUrl}/grade11/units`).pipe(
      catchError(() =>
        this.http.get<Record<string, Omit<G11Unit, 'key'>>>('assets/data/g11-units.json').pipe(
          map((dict) => Object.entries(dict).map(([key, v]) => ({ key, ...v })))
        )
      )
    );
  }

  getG11Vocab(): Observable<G11Vocab[]> {
    return this.http.get<G11Vocab[]>(`${this.baseUrl}/grade11/vocab`).pipe(
      catchError(() => this.http.get<G11Vocab[]>('assets/data/g11-vocab.json'))
    );
  }

  getG11Scramble(): Observable<G11ScrambleSentence[]> {
    return this.http.get<G11ScrambleSentence[]>(`${this.baseUrl}/grade11/scramble`).pipe(
      catchError(() => this.http.get<G11ScrambleSentence[]>('assets/data/g11-scramble.json'))
    );
  }

  getG11Quiz(): Observable<G11QuizItem[]> {
    return this.http.get<G11QuizItem[]>(`${this.baseUrl}/grade11/quiz`).pipe(
      catchError(() => this.http.get<G11QuizItem[]>('assets/data/g11-quiz.json'))
    );
  }

  getProgress(): Observable<ProgressResponse> {
    return this.http.get<ProgressResponse>(`${this.baseUrl}/progress`);
  }

  submitRoundResult(payload: SubmitRoundResultPayload): Observable<ProgressResponse> {
    return this.http.post<ProgressResponse>(`${this.baseUrl}/progress/round-result`, payload);
  }

  addGrade11Score(points: number): Observable<ProgressResponse> {
    return this.http.post<ProgressResponse>(`${this.baseUrl}/progress/grade11-score`, { points });
  }
}
