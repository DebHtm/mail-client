import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Mail, MailFolder, MailSpace, Space } from '../../models/mail';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule, FolderArchive, FolderSymlink, SendHorizontal } from 'lucide-angular';

@Component({
  selector: 'app-mail-info',
  imports: [DatePipe, ReactiveFormsModule, LucideAngularModule],
  templateUrl: './mail-info.html',
  styleUrl: './mail-info.scss',
})
export class MailInfo {
  protected readonly icons = {
    archive: FolderArchive,
    snoozed: FolderSymlink,
    send: SendHorizontal,
  };
  readonly mail = input.required<Mail>();
  readonly spaces = input<Space[]>([]);
  readonly savingSpace = input(false);
  readonly spaceError = input<string | null>(null);
  readonly spaceChanged = output<string | null>();
  readonly folderChanged = output<MailFolder>();
  readonly mailReplyTo = output<string>();
  readonly editRequested = output<void>();
  readonly leterCreated = output<{
    recipient: string;
    subject: string;
    body: string;
    space: MailSpace | null;
  }>();
  readonly deletLeter = output<{
    id: string;
    folder: MailFolder;
  }>();

  readonly backLeter = output<{
    id: string;
    folder: Exclude<MailFolder, 'trash'>;
  }>();

  readonly deleteMail = output<string>();

  readonly form = new FormGroup({
    body: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  submit(folder: MailFolder): void {
    const originalMail = this.mail();
    const { body } = this.form.getRawValue();
    if (this.form.invalid || !body.trim()) {
      this.form.markAllAsTouched();
      return;
    }

    this.leterCreated.emit({
      recipient: originalMail.sender.email,
      subject: `Ответ на: ${originalMail.subject}`,
      body: body.trim(),
      space: originalMail.space,
    });
  }

  spaceId(id: string | number): string {
    return String(id);
  }
}
