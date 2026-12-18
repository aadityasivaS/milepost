import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd(), "src");

// Files/directories excluded from native-element checks per policy
const EXCLUDED_DIRS = [
  path.join(ROOT, "components", "liquid-glass"),
];

// Files with documented exceptions in docs/UI_COMPONENT_POLICY.md
const ALLOWED_EXCEPTIONS = [
  // MapLibre GL JS creates imperative DOM elements
  path.join(ROOT, "features", "atlas", "TravelMap.tsx"),
];

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (EXCLUDED_DIRS.some((ex) => full.startsWith(ex))) continue;
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else if (entry.isFile() && /\.(tsx|ts)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const files = walk(ROOT);
const violations = [];

for (const file of files) {
  if (ALLOWED_EXCEPTIONS.includes(file)) continue;
  const content = fs.readFileSync(file, "utf8");
  const lines = content.split("\n");

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;

    // Flag native <button>
    if (/<button\b/.test(line)) {
      violations.push({
        file: path.relative(process.cwd(), file),
        line: lineNum,
        rule: "Native <button> found — use GlassButton or GlassActionButton",
      });
    }

    // Flag native <select>
    if (/<select\b/.test(line)) {
      violations.push({
        file: path.relative(process.cwd(), file),
        line: lineNum,
        rule: "Native <select> found — use GlassSelect",
      });
    }

    // Flag native <input> except documented type="date" or type="file"
    if (/<input\b/.test(line)) {
      const block = lines.slice(idx, Math.min(lines.length, idx + 8)).join(" ");
      const isDateOrFile = /type=["'](date|file)["']/.test(block);
      if (!isDateOrFile) {
        violations.push({
          file: path.relative(process.cwd(), file),
          line: lineNum,
          rule: "Native <input> found — use GlassInput",
        });
      }
    }

    // Flag generic shadcn button/input imports
    if (/@\/components\/ui\/(button|input|select|dialog|switch|tabs)/.test(line)) {
      violations.push({
        file: path.relative(process.cwd(), file),
        line: lineNum,
        rule: "Generic shadcn/ui control import found — use @/components/liquid-glass",
      });
    }
  });
}

if (violations.length > 0) {
  console.error(`\nUI Component Audit failed with ${violations.length} violation(s):\n`);
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line} — ${v.rule}`);
  }
  console.error("");
  process.exit(1);
} else {
  console.log("\nUI Component Audit passed: 0 unjustified native/generic UI violations.\n");
}

