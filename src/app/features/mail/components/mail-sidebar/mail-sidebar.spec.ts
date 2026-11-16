import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MailSidebar } from './mail-sidebar';

describe('MailSidebar', () => {
  let component: MailSidebar;
  let fixture: ComponentFixture<MailSidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MailSidebar],
    }).compileComponents();

    fixture = TestBed.createComponent(MailSidebar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
