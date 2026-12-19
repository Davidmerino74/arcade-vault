// Hook PreToolUse (supabase apply_migration | execute_sql): la BD solo cambia por migraciones.
const chunks = [];
for await (const c of process.stdin) chunks.push(c);
let input;
try {
  input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
} catch {
  process.exit(0);
}
const tool = input?.tool_name ?? "";
const MSG =
  "BD solo por migraciones: crea supabase/migrations/<timestamp>_<slug>.sql, aplica con `npm run db:push` y regenera tipos con `npm run db:types`. MCP supabase = solo lectura (SELECT).";
const block = () => {
  console.error(MSG);
  process.exit(2);
};
if (tool.endsWith("apply_migration")) block();
if (tool.endsWith("execute_sql")) {
  const query = String(input?.tool_input?.query ?? "")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ")
    .trim()
    .toLowerCase();
  const readOnly = /^(select|with|explain|show|table)\b/.test(query);
  const writes =
    /\b(insert|update|delete|merge|alter|create|drop|truncate|grant|revoke|comment|reindex|vacuum|call|do|copy|security|set\s+role)\b/.test(
      query,
    );
  if (!readOnly || writes) block();
}
process.exit(0);
