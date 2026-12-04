import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ModalKeyboard } from './modal-keyboard';

@Component({
  imports: [ModalKeyboard],
  template: `<section
    appModalKeyboard
    (modalConfirm)="confirm = confirm + 1"
    (modalDismiss)="dismiss = dismiss + 1"
  >
    <input /><textarea></textarea><button type="button">Cancel</button>
  </section>`,
})
class TestModal {
  confirm = 0;
  dismiss = 0;
}

describe('Modal keyboard shortcuts', () => {
  it('confirms from an input, preserves textarea Enter, and supports Ctrl+Enter and Escape', () => {
    const fixture = TestBed.createComponent(TestModal);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    const key = (element: HTMLElement, name: string, ctrlKey = false) => {
      element.dispatchEvent(
        new KeyboardEvent('keydown', { key: name, ctrlKey, bubbles: true, cancelable: true }),
      );
    };
    key(input, 'Enter');
    expect(fixture.componentInstance.confirm).toBe(1);
    key(textarea, 'Enter');
    expect(fixture.componentInstance.confirm).toBe(1);
    key(textarea, 'Enter', true);
    expect(fixture.componentInstance.confirm).toBe(2);
    key(input, 'Escape');
    expect(fixture.componentInstance.dismiss).toBe(1);
    fixture.destroy();
  });

  it('handles only the top modal when two forms are open', () => {
    const first = TestBed.createComponent(TestModal);
    first.detectChanges();
    const second = TestBed.createComponent(TestModal);
    second.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    expect(first.componentInstance.dismiss).toBe(0);
    expect(second.componentInstance.dismiss).toBe(1);
    second.destroy();
    first.destroy();
  });
});
