import { InjectionToken } from '@angular/core';
import type { MailSender } from '../models/mail';

export const CURRENT_MAIL_USER = new InjectionToken<MailSender>('CURRENT_MAIL_USER');
