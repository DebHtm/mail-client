import { Routes } from '@angular/router';
import { MailLayout } from './features/mail/layout/mail-layout/mail-layout';

export const routes: Routes = [
  { path: '', redirectTo: 'mail', pathMatch: 'full' },
  { path: 'mail', component: MailLayout },
  { path: 'mail/:id', component: MailLayout },
];
