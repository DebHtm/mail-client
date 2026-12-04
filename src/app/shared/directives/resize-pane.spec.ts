import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ResizePane, clampPaneWidth } from './resize-pane';

@Component({
  imports: [ResizePane],
  template: '<div #workspace><div [appResizePane]="workspace"></div></div>',
})
class ResizeHost {}

describe('ResizePane', () => {
  it('keeps the reader and list above their minimum widths', () => {
    expect(clampPaneWidth(100, 1000, 360, 304)).toBe(360);
    expect(clampPaneWidth(900, 1000, 360, 304)).toBe(696);
  });

  it('changes the CSS width with the keyboard without involving MailLayout', () => {
    const fixture = TestBed.createComponent(ResizeHost);
    fixture.detectChanges();
    const workspace = fixture.nativeElement.firstElementChild as HTMLElement;
    workspace.getBoundingClientRect = () => ({ width: 1000 }) as DOMRect;
    const handle = workspace.firstElementChild as HTMLElement;
    handle.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }),
    );
    expect(parseFloat(workspace.style.getPropertyValue('--reader-width'))).toBeCloseTo(57);
    expect(handle.getAttribute('role')).toBe('separator');
    fixture.destroy();
  });
});
