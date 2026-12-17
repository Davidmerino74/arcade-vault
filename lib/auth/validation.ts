export const PASSWORD_MIN = 8;
const USERNAME_RE = /^[A-Z0-9_]{3,12}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const normalizeUsername = (value: string) => value.trim().toUpperCase();
export const isValidUsername = (value: string) =>
  USERNAME_RE.test(value) && value !== "INVITADO";
export const isValidEmail = (value: string) => EMAIL_RE.test(value);
