export type ContactInput = { name: string; email: string; msg: string };

export type ContactState =
  | { status: "idle" }
  | { status: "success"; name: string }
  | { status: "error"; message: string; fields: ContactInput };

export const CONTACT_LIMITS = { name: 80, email: 254, msg: 2000 } as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContact(input: ContactInput): string | null {
  const name = input.name.trim();
  const email = input.email.trim();
  const msg = input.msg.trim();

  if (!name || !email || !msg) return "Completa todos los campos.";
  if (name.length > CONTACT_LIMITS.name)
    return `El nombre no puede superar ${CONTACT_LIMITS.name} caracteres.`;
  if (email.length > CONTACT_LIMITS.email || !EMAIL_PATTERN.test(email))
    return "El correo electrónico no es válido.";
  if (msg.length > CONTACT_LIMITS.msg)
    return `El mensaje no puede superar ${CONTACT_LIMITS.msg} caracteres.`;

  return null;
}
