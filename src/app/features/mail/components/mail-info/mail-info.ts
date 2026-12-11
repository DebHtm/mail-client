import {
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  type OnChanges,
  type SimpleChanges,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { LucideAngularModule, FolderArchive, FolderSymlink, SendHorizontal } from 'lucide-angular';
import type { Mail } from '../../models/mail';
import type { MovableFolder } from '../../models/mail-folder';
import type { Space } from '../../models/space';
import type { ReplyReceipt, ReplyRequest } from '../../models/mail-commands';
import { trimmedRequired } from '../../../../shared/forms/trimmed-required';
import { SERVER_API_BASE_URL } from '../../../../server-api.config';
import { linkedParagraphs } from '../../domain/mail-links';
import { MailScheduleForm } from '../mail-schedule-form/mail-schedule-form';

@Component({
  selector: 'app-mail-info',
  imports: [DatePipe, ReactiveFormsModule, LucideAngularModule, MailScheduleForm],
  templateUrl: './mail-info.html',
  styleUrl: './mail-info.scss',
})
export class MailInfo implements OnChanges {
  protected readonly icons = {
    archive: FolderArchive,
    snoozed: FolderSymlink,
    send: SendHorizontal,
  };
  readonly mail = input.required<Mail>();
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
  protected readonly paragraphs = computed(() =>
    linkedParagraphs(this.mail().body, this.mail().links ?? []),
  );
  private readonly apiUrl = inject(SERVER_API_BASE_URL);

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

  protected attachmentUrl(id: string): string {
    return `${this.apiUrl}/emails/${encodeURIComponent(this.mail().id)}/attachments/${encodeURIComponent(id)}`;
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
