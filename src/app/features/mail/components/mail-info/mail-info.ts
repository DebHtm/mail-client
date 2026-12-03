import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Mail, MailFolder, MailSpace, Space } from '../../models/mail';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-mail-info',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './mail-info.html',
  styleUrl: './mail-info.scss',
})
export class MailInfo {
  readonly mail = input.required<Mail>();
  readonly spaces = input<Space[]>([]);
  readonly savingSpace = input(false);
  readonly spaceError = input<string | null>(null);
  readonly spaceChanged = output<string | null>();
  readonly folderChanged = output<MailFolder>();
  readonly mailReplyTo = output<string>();
  readonly leterCreated = output<{
    recipient: string;
    subject: string;
    body: string;
    space: MailSpace | null;
  }>();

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
