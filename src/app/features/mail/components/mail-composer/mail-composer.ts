import { Component, input, output } from '@angular/core';
import { Clock, FileText, Link, LucideAngularModule, Paperclip } from 'lucide-angular';
import { MailFolder, Space } from '../../models/mail';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ModalKeyboard } from '../../../../shared/directives/modal-keyboard';

@Component({
  selector: 'app-mail-composer',
  imports: [LucideAngularModule, ReactiveFormsModule, ModalKeyboard],
  templateUrl: './mail-composer.html',
  styleUrl: './mail-composer.scss',
})
export class MailComposer {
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

  submit(folder: MailFolder): void {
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
