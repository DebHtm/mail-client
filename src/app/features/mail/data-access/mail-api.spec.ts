import { TestBed } from '@angular/core/testing';

import { MailApi } from './mail-api';

describe('MailApi', () => {
  let service: MailApi;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MailApi);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
