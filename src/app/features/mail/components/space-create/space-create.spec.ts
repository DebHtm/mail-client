import { TestBed } from '@angular/core/testing';
import { SpaceCreate } from './space-create';

describe('SpaceCreate', () => {
  it('validates the name and emits the trimmed name and chosen color', async () => {
    await TestBed.configureTestingModule({ imports: [SpaceCreate] }).compileComponents();
    const fixture = TestBed.createComponent(SpaceCreate);
    fixture.detectChanges();
    const events: unknown[] = [];
    fixture.componentInstance.createRequested.subscribe((value) => events.push(value));
    fixture.componentInstance.form.controls.name.setValue('   ');
    fixture.componentInstance.submit();
    expect(events).toEqual([]);
    fixture.componentInstance.form.setValue({ name: '  Study  ', color: 'teal' });
    fixture.componentInstance.submit();
    expect(events).toEqual([{ name: 'Study', color: 'teal' }]);
    fixture.componentRef.setInput('saving', true);
    fixture.detectChanges();
    fixture.componentInstance.submit();
    expect(events.length).toBe(1);
  });
});
