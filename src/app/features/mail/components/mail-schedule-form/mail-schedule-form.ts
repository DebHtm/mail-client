import { Component, ElementRef, input, output, signal, viewChild } from '@angular/core';

function localDateTime(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

@Component({
  selector: 'app-mail-schedule-form',
  template: `
    <form class="schedule-form" (submit)="$event.preventDefault(); submit()">
      <label>
        Дата и время отправки
        <input
          #dateField
          type="datetime-local"
          required
          [value]="initialValue()"
          [min]="minimum"
          [disabled]="saving()"
          [attr.aria-invalid]="error() ? 'true' : null"
        />
      </label>
      <span class="time-zone">Часовой пояс: {{ timeZone }}</span>
      @if (error(); as message) {
        <p role="alert">{{ message }}</p>
      }
      <div class="schedule-actions">
        <button type="submit" [disabled]="saving()">{{ confirmLabel() }}</button>
        <button type="button" [disabled]="saving()" (click)="dismissed.emit()">Закрыть</button>
      </div>
    </form>
  `,
  styles: `
    .schedule-form,
    label {
      display: grid;
      gap: 0.5rem;
      justify-items: start;
    }

    .schedule-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .time-zone {
      font-size: 0.875rem;
    }
  `,
})
export class MailScheduleForm {
  readonly scheduledAt = input<string | null>(null);
  readonly saving = input(false);
  readonly confirmLabel = input.required<string>();
  readonly confirmed = output<string>();
  readonly dismissed = output<void>();
  protected readonly error = signal('');
  protected readonly minimum = localDateTime(new Date(Math.ceil(Date.now() / 60_000) * 60_000));
  protected readonly timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  private readonly dateField = viewChild.required<ElementRef<HTMLInputElement>>('dateField');

  protected initialValue(): string {
    const scheduledAt = this.scheduledAt();
    return scheduledAt ? localDateTime(new Date(scheduledAt)) : '';
  }

  focus(): void {
    this.dateField().nativeElement.focus();
  }

  submit(): void {
    if (this.saving()) return;
    const { value } = this.dateField().nativeElement;
    const date = new Date(value);
    if (!(date.getTime() > Date.now()) || localDateTime(date) !== value) {
      this.error.set('Выберите будущую дату и время.');
      return;
    }
    this.error.set('');
    this.confirmed.emit(date.toISOString());
  }
}
