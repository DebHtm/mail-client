import { DestroyRef, Directive, ElementRef, inject, input, signal } from '@angular/core';
import { Language } from '../i18n/language';

export function clampPaneWidth(
  width: number,
  containerWidth: number,
  min: number,
  reserved: number,
): number {
  return Math.max(min, Math.min(containerWidth - reserved, width));
}

@Directive({
  selector: '[appResizePane]',
  host: {
    role: 'separator',
    tabindex: '0',
    '[attr.aria-label]': "t('Message pane width')",
    'aria-orientation': 'vertical',
    '[attr.aria-valuenow]': 'widthPercent()',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '(pointerdown)': 'start($event)',
    '(pointermove)': 'move($event)',
    '(pointerup)': 'stop()',
    '(pointercancel)': 'stop()',
    '(lostpointercapture)': 'stop()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class ResizePane {
  protected readonly t = inject(Language).text;
  readonly appResizePane = input.required<HTMLElement>();
  protected readonly widthPercent = signal(55);
  private readonly handle = inject<ElementRef<HTMLElement>>(ElementRef);
  private dragging = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.appResizePane().classList.remove('is-resizing');
    });
  }

  protected start(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.handle.nativeElement.setPointerCapture(event.pointerId);
    this.dragging = true;
    this.appResizePane().classList.add('is-resizing');
    event.preventDefault();
  }

  protected move(event: PointerEvent): void {
    if (!this.dragging) return;
    const bounds = this.appResizePane().getBoundingClientRect();
    this.setWidth(bounds.right - event.clientX);
  }

  protected stop(): void {
    this.dragging = false;
    this.appResizePane().classList.remove('is-resizing');
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const width = this.appResizePane().getBoundingClientRect().width;
    this.setWidth((width * (this.widthPercent() + (event.key === 'ArrowLeft' ? 2 : -2))) / 100);
  }

  private setWidth(requested: number): void {
    const container = this.appResizePane();
    const width = container.getBoundingClientRect().width;
    const styles = getComputedStyle(container);
    // CSS and pointer behavior share these values.
    const min = parseFloat(styles.getPropertyValue('--reader-min-width')) || 360;
    const listMin = parseFloat(styles.getPropertyValue('--list-min-width')) || 280;
    const gap = parseFloat(styles.gap) || 24;
    if (width < min + listMin + gap) return;
    const percent = (clampPaneWidth(requested, width, min, listMin + gap) / width) * 100;
    this.widthPercent.set(percent);
    container.style.setProperty('--reader-width', `${percent}%`);
  }
}
