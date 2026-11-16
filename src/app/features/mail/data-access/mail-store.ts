import { Injectable, inject, signal } from '@angular/core';

import { MailApi } from './mail-api';
import { Mail } from '../models/mail';

@Injectable({
  providedIn: 'root',
})
export class MailStore {
  private readonly api = inject(MailApi);

  private readonly mailsState = signal<Mail[]>([]);
  private readonly selectedIdState = signal<string | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

}
