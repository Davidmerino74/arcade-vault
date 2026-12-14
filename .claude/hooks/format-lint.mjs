// Hook PostToolUse (Write|Edit): Prettier, quita líneas en blanco y ESLint.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const chunks = [];
for await (const c of process.stdin) chunks.push(c);

let input;
try {
  input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
} catch {
  process.exit(0);
}

const file = input?.tool_input?.file_path;
if (!file) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const abs = path.resolve(file);
const rel = path.relative(root, abs).split(path.sep).join("/");

if (
  !existsSync(abs) ||
  rel.startsWith("..") ||
  path.isAbsolute(rel) ||
  /^(node_modules|\.next|references|\.git)\//.test(rel)
) {
  process.exit(0);
}

const run = (args) =>
  spawnSync("npx", ["--no-install", ...args], {
    cwd: root,
    encoding: "utf8",
    shell: true,
  });

const prettier = run(["prettier", "--write", "--ignore-unknown", `"${abs}"`]);
if (prettier.status !== 0) {
  console.error(`Prettier falló en ${rel}:\n${prettier.stderr || prettier.stdout}`);
  process.exit(2);
}

// Quita líneas en blanco, salvo las que forman parte de un string o template.
// Markdown, YAML, etc. quedan fuera: ahí las líneas en blanco tienen significado.
const isScript = /\.(js|jsx|ts|tsx|mjs|cjs)$/.test(abs);

const literalRanges = (text) => {
  const source = ts.createSourceFile(abs, text, ts.ScriptTarget.Latest, true);
  const ranges = [];
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isTemplateLiteralToken(node)) {
      ranges.push([node.getStart(source), node.getEnd()]);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return ranges;
};

if (isScript || /\.(css|json)$/.test(abs)) {
  const text = readFileSync(abs, "utf8");
  const ranges = isScript ? literalRanges(text) : [];
  const compact = text.replace(/^[ \t]*\r?\n/gm, (line, offset) =>
    ranges.some(([start, end]) => offset > start && offset < end) ? line : "",
  );
  if (compact !== text) writeFileSync(abs, compact);
}

if (isScript) {
  const eslint = run(["eslint", "--fix", "--no-warn-ignored", `"${abs}"`]);
  if (eslint.status !== 0) {
    console.error(`ESLint con errores en ${rel}:\n${eslint.stdout}${eslint.stderr}`);
    process.exit(2);
  }
}

process.exit(0);
