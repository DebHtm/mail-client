import { TestBed } from '@angular/core/testing';
import { MailComposer } from './mail-composer';

describe('MailComposer lifecycle', () => {
  it('keeps entered values after a save error and prevents closing while saving', async () => {
    await TestBed.configureTestingModule({ imports: [MailComposer] }).compileComponents();
    const fixture = TestBed.createComponent(MailComposer);
    fixture.componentRef.setInput('spaces', []);
    fixture.componentRef.setInput('saving', true);
    fixture.detectChanges();
    fixture.componentInstance.form.controls.body.setValue('Keep this text');
    let closed = false;
    fixture.componentInstance.closed.subscribe(() => (closed = true));
    fixture.componentInstance.close();
    expect(closed).toBe(false);
    fixture.componentRef.setInput('saving', false);
    fixture.componentRef.setInput('saveError', 'Please retry');
    fixture.detectChanges();
    expect(fixture.componentInstance.form.controls.body.value).toBe('Keep this text');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Please retry',
    );
    fixture.componentInstance.close();
    expect(closed).toBe(true);
  });
});
