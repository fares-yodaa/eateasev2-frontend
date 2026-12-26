import { describe, it, expect } from 'vitest';
import { jd, amount, pct, dayName, validatePassword, validEmail } from './format.js';

describe('format helpers', () => {
  it('formats JOD amounts', () => {
    expect(jd(3.2)).toBe('JD 3.20');
    expect(jd('12.345')).toBe('JD 12.35');
    expect(jd(undefined)).toBe('JD 0.00');
  });
  it('shows amounts in readable units', () => {
    expect(amount(1500, 'g')).toBe('1.5 kg');
    expect(amount(250, 'ml')).toBe('250 ml');
    expect(amount(1000, 'ml')).toBe('1 L');
    expect(amount(1, 'pc')).toBe('1 piece');
    expect(amount(2.5, 'pc')).toBe('2.5 pieces');
  });
  it('caps percentages at 100', () => {
    expect(pct(50, 200)).toBe(25);
    expect(pct(300, 200)).toBe(100);
    expect(pct(5, 0)).toBe(0);
  });
  it('names plan days', () => {
    expect(dayName(0)).toBe('Monday');
    expect(dayName(8)).toBe('Tuesday (wk 2)');
  });
  it('validates passwords and emails like the server', () => {
    expect(validatePassword('short1')).toMatch(/8/);
    expect(validatePassword('longpassword')).toMatch(/number/);
    expect(validatePassword('abc12345')).toBeNull();
    expect(validEmail('lina@example.com')).toBe(true);
    expect(validEmail('lina@')).toBe(false);
  });
});
