import { describe, expect, it } from 'vitest';
import { nextStatus, statusForKey, toStatus } from './constants';

describe('statuses', () => {
  it('cycles none → caught → lucky → none, never through the retired 1', () => {
    expect([0, 2, 3].map((s) => nextStatus(s))).toEqual([2, 3, 0]);
    expect(nextStatus(1)).toBe(2); // anything unknown counts as none
  });
  it('maps keys 0-2 to none, caught, lucky', () => {
    expect(['0', '1', '2'].map(statusForKey)).toEqual([0, 2, 3]);
    expect(['3', 'a', '', ' ', 'Enter'].map(statusForKey)).toEqual([null, null, null, null, null]);
  });
  it('reads retired or unknown stored values as none', () => {
    expect([0, 1, 2, 3, 4, undefined].map(toStatus)).toEqual([0, 0, 2, 3, 0, 0]);
  });
});
