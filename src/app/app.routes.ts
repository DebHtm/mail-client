import { Routes } from '@angular/router';
import { AuthHelp } from './features/auth/auth-help';
import { AuthPage } from './features/auth/auth-page';
import { requireGuest, requireSession } from './features/auth/auth-navigation';
import { MailLayout } from './features/mail/layout/mail-layout/mail-layout';
import { MailSession } from './features/mail/layout/mail-session';

export const routes: Routes = [
  { path: '', redirectTo: 'mail', pathMatch: 'full' },
  { path: 'login/help', component: AuthHelp, title: 'Sign-in help' },
  { path: 'login', component: AuthPage, canActivate: [requireGuest], title: 'Sign in to Mail' },
  {
    path: 'mail',
    title: 'Mail',
    component: MailSession,
    canActivate: [requireSession],
    children: [
      { path: '', component: MailLayout },
      { path: ':id', component: MailLayout },
    ],
  },
];
