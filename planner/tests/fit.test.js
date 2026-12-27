import test from 'node:test';
import assert from 'node:assert/strict';
import { beats, vital } from '../js/fit.js';

test('the heart range comes from the newest day that has both ends', () => {
  const S = { fit: { '2027-01-01': { lo: 52, hi: 131 }, '2027-01-03': { lo: 50, hi: 150 }, '2027-01-04': { lo: 49 }, '2027-01-09': { lo: 40, hi: 90 } } };
  assert.deepEqual(beats(S, '2027-01-05'), { d: '2027-01-03', lo: 50, hi: 150 });
  assert.equal(vital(S, 'hr', '2027-01-05'), null);
  assert.equal(beats({ fit: { '2027-01-01': { hr: 60 } } }, '2027-01-05'), null);
});
