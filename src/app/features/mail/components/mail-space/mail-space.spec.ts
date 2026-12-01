import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MailSpace } from './mail-space';

describe('MailSpace', () => {
  let component: MailSpace;
  let fixture: ComponentFixture<MailSpace>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MailSpace],
    }).compileComponents();

    fixture = TestBed.createComponent(MailSpace);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
