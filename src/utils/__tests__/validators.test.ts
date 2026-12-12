import { describe, expect, it } from 'vitest';
import {
  isNonNegativeNumber,
  isPositiveInteger,
  isRequired,
  isValidEmail,
  isValidPhone,
} from '../validators';

describe('validators', () => {
  it('validates required strings and numbers', () => {
    expect(isRequired('  Atta  ')).toBe(true);
    expect(isRequired('   ')).toBe(false);
    expect(isNonNegativeNumber(0)).toBe(true);
    expect(isNonNegativeNumber(-1)).toBe(false);
    expect(isPositiveInteger(1)).toBe(true);
    expect(isPositiveInteger(0)).toBe(false);
    expect(isPositiveInteger(1.5)).toBe(false);
  });

  it('validates emails and phone numbers', () => {
    expect(isValidEmail('admin@stockflow.in')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidPhone('+91 98230 45120')).toBe(true);
    expect(isValidPhone('123')).toBe(false);
  });
});
