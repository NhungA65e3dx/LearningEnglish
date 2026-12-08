import { Routes } from '@angular/router';
import { ToeicPlayPageComponent } from './features/toeic-play/toeic-play-page.component';
import { VocabBankPageComponent } from './features/vocab-bank/vocab-bank-page.component';
import { Grade11PageComponent } from './features/grade11/grade11-page.component';

export const routes: Routes = [
  { path: '', redirectTo: 'play', pathMatch: 'full' },
  { path: 'play', component: ToeicPlayPageComponent },
  { path: 'vocab', component: VocabBankPageComponent },
  { path: 'grade11', component: Grade11PageComponent },
  { path: '**', redirectTo: 'play' }
];
