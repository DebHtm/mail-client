import { Injectable, computed, inject, signal } from '@angular/core';

import { MailApi } from './mail-api';
import { Mail } from '../models/mail';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Injectable({
  providedIn: 'root',
})
export class MailStore {
  private readonly api = inject(MailApi);

  private readonly mailsState = signal<Mail[]>([]);
  private readonly selectedIdState = signal<string | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly mails = this.mailsState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();

  readonly selectedMail = computed(
    () => this.mailsState().find((mail) => mail.id === this.selectedIdState()) ?? null,
  );

  private readonly untilDestroyed = takeUntilDestroyed();
}


// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП
// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП

// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП
// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП
// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП
// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП
// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП
// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП
// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП
// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП

// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП
// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП
// ДОПИСАТТ ТУ ЗАГРУЗКУ ПИСЕМ ЫТФЩОПИЫЩПЦЩШПЦЩШУПОЦШЩПОУШПЦУП

