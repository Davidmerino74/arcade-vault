export const PASSWORD_MIN = 8;
/** Debe coincidir con Supabase: mín. 8 + minúscula, mayúscula, dígito y símbolo. */
export const isStrongPassword = (value: string) =>
  value.length >= PASSWORD_MIN &&
  /[a-z]/.test(value) &&
  /[A-Z]/.test(value) &&
  /\d/.test(value) &&
  /[^A-Za-z0-9]/.test(value);
export const PASSWORD_HINT =
  "Mínimo 8 caracteres con minúscula, mayúscula, número y símbolo.";
const USERNAME_RE = /^[A-Z0-9_]{3,12}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const normalizeUsername = (value: string) => value.trim().toUpperCase();
export const isValidUsername = (value: string) =>
  USERNAME_RE.test(value) && value !== "INVITADO";
export const isValidEmail = (value: string) => EMAIL_RE.test(value);
