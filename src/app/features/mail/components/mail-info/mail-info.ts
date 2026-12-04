import { Component, input, output, type OnChanges, type SimpleChanges } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { LucideAngularModule, FolderArchive, FolderSymlink, SendHorizontal } from 'lucide-angular';
import type { Mail } from '../../models/mail';
import type { MailFolder } from '../../models/mail-folder';
import type { Space } from '../../models/space';
import type { ReplyReceipt, ReplyRequest } from '../../models/mail-commands';
import { trimmedRequired } from '../../../../shared/forms/trimmed-required';

@Component({
  selector: 'app-mail-info',
  imports: [DatePipe, ReactiveFormsModule, LucideAngularModule],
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
  readonly spaces = input<readonly Space[]>([]);
  readonly busy = input(false);
  readonly replySaving = input(false);
  readonly replyError = input<string | null>(null);
  readonly replySaved = input<ReplyReceipt | null>(null);
  readonly spaceChanged = output<string | null>();
  readonly folderChanged = output<MailFolder>();
  readonly originalRequested = output<string>();
  readonly editRequested = output<void>();
  readonly replyRequested = output<ReplyRequest>();
  readonly trashRequested = output<string>();
  readonly restoreRequested = output<string>();
  readonly deleteRequested = output<string>();

  readonly form = new FormGroup({
    body: new FormControl('', { nonNullable: true, validators: [trimmedRequired] }),
  });

  ngOnChanges(changes: SimpleChanges): void {
    const previousMail = changes['mail']?.previousValue as Mail | undefined;
    if (changes['mail'] && previousMail?.id !== this.mail().id) {
      this.form.reset();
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
