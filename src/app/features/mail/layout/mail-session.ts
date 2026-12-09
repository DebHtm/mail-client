import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthSession } from '../../auth/auth-session';
import { CURRENT_MAIL_USER } from '../data-access/current-user';
import { MailStore } from '../data-access/mail-store';
import { SpacesStore } from '../data-access/spaces-store';
import type { MailSender } from '../models/mail';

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
          name: 'Вы',
          email: profile.email,
          initials: 'ВЫ',
          avatarUrl: null,
          avatarTheme: 'purple',
        };
      },
    },
  ],
})
export class MailSession {}
