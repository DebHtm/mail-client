import { Language } from '../../../../shared/i18n/language';
import {
  inject,
  Component,
  input,
  output,
  signal,
  type OnChanges,
  type SimpleChanges,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Archive, Clock, LucideAngularModule, SendHorizontal, Trash2 } from 'lucide-angular';
import type { Mail } from '../../models/mail';
import type { MovableFolder } from '../../models/mail-folder';
import type { Space } from '../../models/space';
import type { ReplyReceipt, ReplyRequest } from '../../models/mail-commands';
import { trimmedRequired } from '../../../../shared/forms/trimmed-required';
import { MailScheduleForm } from '../mail-schedule-form/mail-schedule-form';
import { MailBody } from './mail-body';
import { MailOriginal } from './mail-original';

@Component({
  selector: 'app-mail-info',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    LucideAngularModule,
    MailScheduleForm,
    MailBody,
    MailOriginal,
  ],
  templateUrl: './mail-info.html',
  styleUrl: './mail-info.scss',
})
export class MailInfo implements OnChanges {
  private readonly language = inject(Language);
  protected readonly t = this.language.text;
  protected readonly locale = this.language.current;
  protected readonly icons = {
    archive: Archive,
    send: SendHorizontal,
    snoozed: Clock,
    trash: Trash2,
  };
  readonly mail = input.required<Mail>();
  readonly originalMail = input<Mail | null>(null);
  readonly spaces = input<readonly Space[] | null>(null);
  readonly busy = input(false);
  readonly replySaving = input(false);
  readonly replyError = input<string | null>(null);
  readonly replySaved = input<ReplyReceipt | null>(null);
  readonly spaceChanged = output<string | null>();
  readonly folderChanged = output<MovableFolder>();
  readonly originalRequested = output<string>();
  readonly editRequested = output<void>();
  readonly replyRequested = output<ReplyRequest>();
  readonly trashRequested = output<string>();
  readonly restoreRequested = output<string>();
  readonly deleteRequested = output<string>();
  readonly rescheduleRequested = output<string>();
  readonly cancelScheduleRequested = output<void>();
  protected readonly spaceControl = new FormControl('', { nonNullable: true });
  protected readonly schedulePicker = signal(false);
  readonly form = new FormGroup({
    body: new FormControl('', { nonNullable: true, validators: [trimmedRequired] }),
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['mail'] || changes['busy']) {
      this.spaceControl.setValue(this.mail().space?.id ?? '', { emitEvent: false });
      if (this.busy()) this.spaceControl.disable({ emitEvent: false });
      else this.spaceControl.enable({ emitEvent: false });
    }
    const previousMail = changes['mail']?.previousValue as Mail | undefined;
    if (changes['mail'] && previousMail?.id !== this.mail().id) {
      this.form.reset();
    }
    if (
      changes['mail'] &&
      (previousMail?.id !== this.mail().id ||
        previousMail?.scheduledAt !== this.mail().scheduledAt ||
        this.mail().scheduleFailed)
    ) {
      this.schedulePicker.set(false);
    }
    if (changes['replySaved']) {
      const receipt = this.replySaved();
      if (
        receipt?.mailId === this.mail().id &&
        receipt.body === this.form.controls.body.value.trim()
      ) {
        this.form.reset();
      }
    }
  }

  submitReply(): void {
    if (this.replySaving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.replyRequested.emit({
      mailId: this.mail().id,
      body: this.form.controls.body.value.trim(),
    });
  }
}
