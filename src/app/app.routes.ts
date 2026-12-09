import { Routes } from '@angular/router';
import { AuthPage } from './features/auth/auth-page';
import { requireGuest, requireSession } from './features/auth/auth-navigation';
import { MailLayout } from './features/mail/layout/mail-layout/mail-layout';
import { MailSession } from './features/mail/layout/mail-session';

export const routes: Routes = [
  { path: '', redirectTo: 'mail', pathMatch: 'full' },
  { path: 'login', component: AuthPage, canActivate: [requireGuest] },
  {
    path: 'mail',
    component: MailSession,
    canActivate: [requireSession],
    children: [
      { path: '', component: MailLayout },
      { path: ':id', component: MailLayout },
    ],
  },
];
