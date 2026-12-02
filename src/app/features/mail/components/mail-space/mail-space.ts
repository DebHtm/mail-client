import { Component, output } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import type { MailColor } from '../../models/mail';
import { ModalKeyboard } from '../../../../shared/directives/modal-keyboard';

@Component({
  selector: 'app-mail-space',
  imports: [ReactiveFormsModule, ModalKeyboard],
  templateUrl: './mail-space.html',
  styleUrl: './mail-space.scss',
})
export class MailSpace {
  readonly spaceCreated = output<{
    name: string;
    color: MailColor;
  }>();

  readonly cancelled = output<void>();

  readonly colors: { value: MailColor; label: string }[] = [
    { value: 'purple', label: 'Фиолетовый' },
    { value: 'orange', label: 'Оранжевый' },
    { value: 'teal', label: 'Бирюзовый' },
  ];

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    color: new FormControl<MailColor>('purple', {
      nonNullable: true,
    }),
  });

  submit(): void {
    const { name, color } = this.form.getRawValue();
    const trimmedName = name.trim();

    if (this.form.invalid || !trimmedName) {
      this.form.markAllAsTouched();
      return;
    }

    this.spaceCreated.emit({ name: trimmedName, color });
  }
}
