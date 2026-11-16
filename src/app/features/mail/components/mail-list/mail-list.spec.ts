import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MailList } from './mail-list';

describe('MailList', () => {
  let component: MailList;
  let fixture: ComponentFixture<MailList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MailList],
    }).compileComponents();

    fixture = TestBed.createComponent(MailList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
