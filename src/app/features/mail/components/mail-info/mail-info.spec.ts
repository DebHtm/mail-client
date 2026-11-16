import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MailInfo } from './mail-info';

describe('MailInfo', () => {
  let component: MailInfo;
  let fixture: ComponentFixture<MailInfo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MailInfo],
    }).compileComponents();

    fixture = TestBed.createComponent(MailInfo);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
