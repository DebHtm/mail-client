import { Language } from '../../../../shared/i18n/language';
import { inject, Component, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, type ValidatorFn } from '@angular/forms';
import { SPACE_COLORS, type CreateSpaceRequest, type MailColor } from '../../models/space';
import { ModalKeyboard } from '../../../../shared/directives/modal-keyboard';
import { trimmedRequired } from '../../../../shared/forms/trimmed-required';

const spaceNameMaxLength: ValidatorFn = (control) =>
  Array.from(String(control.value).trim()).length > 80 ? { nameTooLong: true } : null;

@Component({
  selector: 'app-space-create',
  imports: [ReactiveFormsModule, ModalKeyboard],
  templateUrl: './space-create.html',
  styleUrl: './space-create.scss',
})
export class SpaceCreate {
  protected readonly t = inject(Language).text;
  readonly saving = input(false);
  readonly saveError = input<string | null>(null);
  readonly createRequested = output<CreateSpaceRequest>();
  readonly cancelled = output<void>();
  readonly colors = SPACE_COLORS;

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [trimmedRequired, spaceNameMaxLength],
    }),
    color: new FormControl<MailColor>('purple', { nonNullable: true }),
  });

  close(): void {
    if (!this.saving()) this.cancelled.emit();
  }

  submit(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, color } = this.form.getRawValue();
    this.createRequested.emit({ name: name.trim(), color });
  }
}
