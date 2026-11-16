import { TestBed } from '@angular/core/testing';

import { MailStore } from './mail-store';

describe('MailStore', () => {
  let service: MailStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MailStore);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
