"use server";

import { Resend } from "resend";
import { validateContact, type ContactState } from "@/lib/contact";

const DEFAULT_FROM = "Arcade Vault <onboarding@resend.dev>";
const SEND_ERROR = "No se pudo enviar el mensaje. Inténtalo de nuevo.";

function readField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function sendContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const fields = {
    name: readField(formData, "name"),
    email: readField(formData, "email"),
    msg: readField(formData, "msg"),
  };
  // El nombre va en el asunto: sin saltos de línea.
  const name = fields.name.replace(/[\r\n]+/g, " ").trim();

  // Honeypot: se finge éxito para no dar pistas al bot.
  if (readField(formData, "website")) return { status: "success", name };

  const invalid = validateContact(fields);
  if (invalid) return { status: "error", message: invalid, fields };

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    console.error("Contacto: falta RESEND_API_KEY o CONTACT_TO_EMAIL.");
    return { status: "error", message: SEND_ERROR, fields };
  }

  const email = fields.email.trim();

  try {
    const { error } = await new Resend(apiKey).emails.send({
      from: process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM,
      to,
      replyTo: email,
      subject: `[Arcade Vault] Contacto de ${name}`,
      text: `Nombre: ${name}\nCorreo: ${email}\n\n${fields.msg.trim()}`,
    });

    if (error) {
      console.error("Contacto: error de Resend.", error);
      return { status: "error", message: SEND_ERROR, fields };
    }
  } catch (error) {
    console.error("Contacto: fallo al enviar.", error);
    return { status: "error", message: SEND_ERROR, fields };
  }

  return { status: "success", name };
}
