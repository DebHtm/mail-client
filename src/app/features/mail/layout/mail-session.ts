import { Component, DOCUMENT, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { filter, fromEvent, interval, merge } from 'rxjs';
import { AuthSession } from '../../auth/auth-session';
import { CURRENT_MAIL_USER } from '../data-access/current-user';
import { MailStore } from '../data-access/mail-store';
import { SpacesStore } from '../data-access/spaces-store';
import type { MailSender } from '../models/mail';

const MAIL_REFRESH_INTERVAL_MS = 15_000;

@Component({
  selector: 'app-mail-session',
  imports: [RouterOutlet],
  template: '<router-outlet />',
  providers: [
    MailStore,
    SpacesStore,
    {
      provide: CURRENT_MAIL_USER,
      useFactory: (): MailSender => {
        const profile = inject(AuthSession).profile();
        if (!profile) throw new Error('The mail screen requires an authenticated user');
        return {
          name: 'You',
          email: profile.email,
          initials: 'YOU',
          avatarUrl: null,
          avatarTheme: 'purple',
        };
      },
    },
  ],
})
export class MailSession {
  constructor() {
    const document = inject(DOCUMENT);
    const mailStore = inject(MailStore);
    merge(interval(MAIL_REFRESH_INTERVAL_MS), fromEvent(document, 'visibilitychange'))
      .pipe(
        filter(() => document.visibilityState === 'visible'),
        takeUntilDestroyed(),
      )
      .subscribe(() => void mailStore.refresh());
  }
}
