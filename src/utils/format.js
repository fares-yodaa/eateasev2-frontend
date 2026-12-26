export const jd = (n) => 'JD ' + (Number(n) || 0).toFixed(2);
export const UNIT_NAMES = { g: 'grams', ml: 'millilitres', pc: 'pieces' };
// 1500 g -> 1.5 kg, 250 ml -> 250 ml, 1 pc -> 1 piece
export const amount = (quantity, unit) => {
  const n = Number(quantity) || 0;
  if (unit === 'pc') return Math.round(n * 100) / 100 + (n === 1 ? ' piece' : ' pieces');
  if (n >= 1000) return Math.round(n / 10) / 100 + (unit === 'ml' ? ' L' : ' kg');
  return Math.round(n) + ' ' + unit;
};
export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const dayName = (i) => DAY_NAMES[i % 7] + (i >= 7 ? ' (wk 2)' : '');
export const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const timeAgo = (d) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago';
  if (s < 86400) return Math.round(s / 3600) + ' h ago';
  return Math.round(s / 86400) + ' d ago';
};
export const pct = (part, whole) => (whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0);
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');

// Client-side validation helpers (mirrors the server rules so users get instant feedback)
export function validatePassword(pw) {
  if (!pw || pw.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Za-z]/.test(pw)) return 'Password needs a letter';
  if (!/[0-9]/.test(pw)) return 'Password needs a number';
  return null;
}
export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e || '');
