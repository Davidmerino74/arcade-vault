---
name: telegram-send
description: Envía un mensaje de texto a Telegram con el bot del usuario (sendMessage). Uso /telegram-send <mensaje>.
disable-model-invocation: true
argument-hint: <mensaje>
allowed-tools: Bash(curl *)
---

Envía `$ARGUMENTS` a Telegram con un POST a la API de bots.

Credenciales: variables de entorno `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID`, definidas en `.claude/settings.local.json` (`env`, ignorado por git). Nunca las imprimas ni las escribas en otro fichero.

Pasos:

1. Si `$ARGUMENTS` está vacío, pide el mensaje y para.
2. Si falta alguna variable (`[ -z "$TELEGRAM_BOT_TOKEN" ]`), avisa de que hay que rellenarla en `.claude/settings.local.json` y para.
3. Ejecuta (Bash):

```bash
curl -s -X POST "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
  --data-urlencode "chat_id=${TELEGRAM_CHAT_ID}" \
  --data-urlencode "text=$ARGUMENTS"
```

4. Respuesta con `"ok":true` → confirma "Enviado". Si `ok:false`, muestra solo `description` (sin token). Informa conciso.
