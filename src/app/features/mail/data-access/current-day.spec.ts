import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { CurrentDay } from './current-day';

describe('CurrentDay', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('updates date-based groups after local midnight without a new HTTP response', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 4, 23, 59, 59));
    const day = TestBed.inject(CurrentDay);
    expect(day.key()).toBe('2026-12-04');
    vi.advanceTimersByTime(1100);
    expect(day.key()).toBe('2026-12-05');
  });
});
