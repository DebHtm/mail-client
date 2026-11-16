import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MailCardleter } from './mail-cardleter';

describe('MailCardleter', () => {
  let component: MailCardleter;
  let fixture: ComponentFixture<MailCardleter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MailCardleter],
    }).compileComponents();

    fixture = TestBed.createComponent(MailCardleter);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
