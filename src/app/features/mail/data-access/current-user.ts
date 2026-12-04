import { InjectionToken } from '@angular/core';
import type { MailSender } from '../models/mail';

// Temporary profile until authentication is implemented; one source for new mail and replies.
export const CURRENT_MAIL_USER = new InjectionToken<MailSender>('CURRENT_MAIL_USER', {
  providedIn: 'root',
  factory: () => ({
    name: 'Вы',
    email: 'me@my-mail.dev',
    initials: 'ВЫ',
    avatarUrl: null,
    avatarTheme: 'purple',
  }),
});
