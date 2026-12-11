import {
  Component,
  computed,
  input,
  output,
  type OnChanges,
  type SimpleChanges,
} from '@angular/core';
import { Clock, FileText, Link, LucideAngularModule, Paperclip } from 'lucide-angular';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Mail } from '../../models/mail';
import type { Space } from '../../models/space';
import type { ComposerFolder } from '../../models/mail-folder';
import type { ComposeMailRequest } from '../../models/mail-commands';
import { ModalKeyboard } from '../../../../shared/directives/modal-keyboard';
import { trimmedRequired } from '../../../../shared/forms/trimmed-required';

@Component({
  selector: 'app-mail-composer',
  imports: [LucideAngularModule, ReactiveFormsModule, ModalKeyboard],
  templateUrl: './mail-composer.html',
  styleUrl: './mail-composer.scss',
})
export class MailComposer implements OnChanges {
  readonly draft = input<Mail | null>(null);
  readonly spaces = input<readonly Space[] | null>(null);
  readonly saving = input(false);
  readonly saveError = input<string | null>(null);
  readonly closed = output<void>();
  readonly saveRequested = output<ComposeMailRequest>();
  protected readonly availableSpaces = computed(() => {
    const spaces = this.spaces() ?? [];
    const previous = this.draft()?.space;
    return previous && !spaces.some((space) => space.id === previous.id)
      ? [...spaces, previous]
      : spaces;
  });
  protected readonly icons = { paperclip: Paperclip, link: Link, clock: Clock, file: FileText };

  readonly form = new FormGroup({
    recipient: new FormControl('', {
      nonNullable: true,
      validators: [trimmedRequired, Validators.email],
    }),
    subject: new FormControl('', { nonNullable: true, validators: [trimmedRequired] }),
    body: new FormControl('', { nonNullable: true, validators: [trimmedRequired] }),
    spaceId: new FormControl('', { nonNullable: true }),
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

  close(): void {
    if (!this.saving()) this.closed.emit();
  }

  submit(folder: ComposerFolder): void {
    if (this.saving()) return;
    if (folder === 'sent' && this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saveRequested.emit({ ...this.form.getRawValue(), folder });
  }
}
