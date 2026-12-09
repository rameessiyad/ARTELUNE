const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidEmail = (v: string) => EMAIL_RE.test(v.trim());

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  /** Matches the server's hard requirement: 8+ chars, a letter and a number. */
  meetsMinimum: boolean;
}

export function passwordStrength(pw: string): PasswordStrength {
  const meetsMinimum = pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
  if (!pw) return { score: 0, label: "", meetsMinimum };
  let points = 0;
  if (pw.length >= 8) points++;
  if (pw.length >= 12) points++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) points++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) points++;
  const score = (meetsMinimum ? Math.max(1, points) : Math.min(points, 1)) as PasswordStrength["score"];
  return { score, label: ["", "Weak", "Fair", "Good", "Strong"][score] ?? "", meetsMinimum };
}