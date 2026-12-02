import { DOCUMENT } from '@angular/common';
import { afterNextRender, Directive, ElementRef, inject, output } from '@angular/core';

@Directive({
  selector: '[appModalKeyboard]',
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class ModalKeyboard {
  readonly modalConfirm = output<void>();
  readonly modalDismiss = output<void>();
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);

  constructor() {
    afterNextRender(() => {
      const dialog = this.element.nativeElement;
      const field = dialog.querySelector<HTMLElement>('input:not([type="radio"]), textarea')
        ?? dialog.querySelector<HTMLElement>('button');
      field?.focus();
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.isComposing || event.repeat || event.defaultPrevented) return;
    const dialogs = this.document.querySelectorAll('[appModalKeyboard]');
    if (dialogs.item(dialogs.length - 1) !== this.element.nativeElement) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.modalDismiss.emit();
      return;
    }
    if (event.key !== 'Enter') return;
    const target = event.target as HTMLElement | null;
    // Let buttons and selects keep their native keyboard behavior.
    if (target?.closest('button, select')) return;
    if (target?.closest('textarea, [contenteditable="true"]') && !event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    this.modalConfirm.emit();
  }
}
