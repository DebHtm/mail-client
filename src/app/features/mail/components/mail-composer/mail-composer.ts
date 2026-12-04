import { Component, input, output, OnChanges, SimpleChanges } from '@angular/core';
import { Clock, FileText, Link, LucideAngularModule, Paperclip } from 'lucide-angular';
import { Mail, MailFolder, Space } from '../../models/mail';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ModalKeyboard } from '../../../../shared/directives/modal-keyboard';

@Component({
  selector: 'app-mail-composer',
  imports: [LucideAngularModule, ReactiveFormsModule, ModalKeyboard],
  templateUrl: './mail-composer.html',
  styleUrl: './mail-composer.scss',
})
export class MailComposer implements OnChanges {
  readonly draft = input<Mail | null>(null);
  readonly saving = input(false);
  readonly saveError = input<string | null>(null);
  protected readonly icons = { paperclip: Paperclip, link: Link, clock: Clock, file: FileText };
  readonly closed = output<void>();
  readonly workSpace = input.required<Space[]>();
  readonly leterCreated = output<{
    recipient: string;
    subject: string;
    body: string;
    spaceId: string;
    folder: MailFolder;
  }>();

  readonly form = new FormGroup({
    recipient: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    subject: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    body: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    spaceId: new FormControl('', {
      nonNullable: true,
    }),
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['draft']) return;
    const draft = this.draft();
    this.form.reset({
      recipient: draft?.recipient ?? '',
      subject: draft?.subject ?? '',
      body: draft?.body.join('\n\n') ?? '',
      spaceId: draft?.space?.id ?? '',
    });
  }

  submit(folder: MailFolder): void {
    if (this.saving()) return;
    if (folder === 'sent' && this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.leterCreated.emit({
      ...this.form.getRawValue(),
      folder,
    });
  }
}
