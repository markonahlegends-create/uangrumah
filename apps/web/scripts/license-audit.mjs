import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const appDirectory = path.resolve(scriptDirectory, "..");
const repositoryDirectory = path.resolve(appDirectory, "../..");
const nodeModules = path.join(appDirectory, "node_modules");
const outputPath = path.join(repositoryDirectory, "docs", "open-source-license-audit.md");

const allowedLicenses = new Set([
  "0BSD",
  "Apache-2.0",
  "BlueOak-1.0.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "CC-BY-4.0",
  "CC0-1.0",
  "ISC",
  "LGPL-3.0-or-later",
  "MIT",
  "MPL-2.0",
  "PostgreSQL",
  "Python-2.0",
]);

const packages = new Map();

function readPackages(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;

    const entryPath = path.join(directory, entry.name);
    if (entry.name.startsWith("@")) {
      readPackages(entryPath);
      continue;
    }

    const manifestPath = path.join(entryPath, "package.json");
    if (fs.existsSync(manifestPath)) {
      try {
        const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
        const license =
          typeof manifest.license === "string"
            ? manifest.license
            : Array.isArray(manifest.licenses)
              ? manifest.licenses.map((item) => item.type).filter(Boolean).join(" AND ")
              : "UNKNOWN";
        const key = `${manifest.name}@${manifest.version}`;
        if (!packages.has(key)) {
          packages.set(key, {
            name: manifest.name,
            version: manifest.version,
            license,
          });
        }
      } catch {
        // A malformed transitive package is reported by npm itself; keep auditing the rest.
      }
    }

    const nestedModules = path.join(entryPath, "node_modules");
    if (fs.existsSync(nestedModules)) readPackages(nestedModules);
  }
}

function licenseTokens(expression) {
  return expression
    .replaceAll("(", " ")
    .replaceAll(")", " ")
    .split(/\s+(?:AND|OR|WITH)\s+/i)
    .map((token) => token.trim())
    .filter(Boolean);
}

readPackages(nodeModules);
const rows = [...packages.values()].sort((a, b) => a.name.localeCompare(b.name));
const unknown = rows.filter(
  (row) =>
    !row.license ||
    row.license === "UNKNOWN" ||
    licenseTokens(row.license).some((token) => !allowedLicenses.has(token)),
);

const summary = rows.reduce((result, row) => {
  result[row.license] = (result[row.license] ?? 0) + 1;
  return result;
}, {});

const markdown = `# Audit Lisensi Open Source

**Dibuat:** ${new Date().toISOString()}  
**Cakupan:** seluruh package di \`apps/web/node_modules\`, termasuk development dependency.  
**Hasil:** ${rows.length} package unik; ${unknown.length} package memerlukan pemeriksaan manual.

Audit ini membaca metadata lisensi pada lockfile/package terpasang. Ini bukan nasihat hukum. Lisensi package baru wajib diperiksa sebelum ditambahkan.

## Ringkasan lisensi

| Lisensi | Jumlah package |
|---|---:|
${Object.entries(summary)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([license, count]) => `| ${license} | ${count} |`)
  .join("\n")}

## Package yang memerlukan pemeriksaan

${
  unknown.length
    ? unknown.map((row) => `- ${row.name}@${row.version}: ${row.license}`).join("\n")
    : "Tidak ada. Semua lisensi yang terdeteksi termasuk dalam allowlist proyek."
}

## Daftar package

| Package | Versi | Lisensi |
|---|---|---|
${rows.map((row) => `| ${row.name} | ${row.version} | ${row.license} |`).join("\n")}
`;

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, markdown);

console.log(`Audit selesai: ${rows.length} package, ${unknown.length} perlu pemeriksaan.`);
console.log(`Laporan: ${path.relative(repositoryDirectory, outputPath)}`);

if (unknown.length > 0) process.exitCode = 1;
