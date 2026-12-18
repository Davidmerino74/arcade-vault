
## Checklist de seguridad básico

- [x] RLS: Row Level Security habilitado en `games`, `scores` y `profiles`
- [x] Minimum password length — mínimo 8 caracteres (más requisitos de complejidad en el dashboard)
- [ ] Leaked password protection — (el warning 4). Excepción: requiere plan Pro, ver `supabase/README.md`
- [x] Max signup rate — 10 requests/5 min por IP
- [x] Headers de seguridad en Next.js (+ Permissions-Policy y HSTS en producción)

  Ej:

```ts
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];

// En la config de Next.js:
headers: async () => [
  { source: '/(.*)', headers: securityHeaders }
]
```

## Por el lado de Supabase:

- [x] Panel de warnings de Supabase: solo queda leaked password protection (plan Pro)
