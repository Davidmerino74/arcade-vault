export const AUTH_ERRORS = {
  credentials: "EMAIL O CONTRASEÑA INCORRECTOS",
  unconfirmed: "CONFIRMA TU EMAIL ANTES DE ENTRAR. REVISA TU CORREO",
  taken: "ESE NOMBRE YA ESTÁ OCUPADO",
  username: "NOMBRE NO VÁLIDO: 3-12 CARACTERES (A-Z, 0-9 Y _)",
  email: "ESCRIBE UN EMAIL VÁLIDO",
  password:
    "CONTRASEÑA DÉBIL: MÍN. 8 CARACTERES CON MINÚSCULA, MAYÚSCULA, NÚMERO Y SÍMBOLO",
  samePassword: "LA CONTRASEÑA NUEVA DEBE SER DISTINTA DE LA ANTERIOR",
  missingPassword: "ESCRIBE TU CONTRASEÑA",
  link: "EL ENLACE HA CADUCADO O NO ES VÁLIDO",
  rate: "DEMASIADOS INTENTOS. ESPERA UNOS MINUTOS",
  generic: "ALGO HA FALLADO. INTÉNTALO DE NUEVO",
} as const;
/** Traduce el `code` de un error de Supabase Auth. */
export function authErrorMessage(code: string | undefined) {
  switch (code) {
    case "invalid_credentials":
      return AUTH_ERRORS.credentials;
    case "email_not_confirmed":
      return AUTH_ERRORS.unconfirmed;
    case "weak_password":
      return AUTH_ERRORS.password;
    case "same_password":
      return AUTH_ERRORS.samePassword;
    case "email_address_invalid":
      return AUTH_ERRORS.email;
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return AUTH_ERRORS.rate;
    default:
      return AUTH_ERRORS.generic;
  }
}
