import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");

if (process.env.BUILD_STANDALONE !== "true") {
  console.log("Lewati penyalinan standalone (BUILD_STANDALONE tidak aktif).");
  process.exit(0);
}

if (!fs.existsSync(standalone)) {
  console.error("Standalone output tidak ditemukan. Jalankan npm run build.");
  process.exit(1);
}

fs.cpSync(path.join(root, "public"), path.join(standalone, "public"), {
  recursive: true,
});
fs.cpSync(
  path.join(root, ".next", "static"),
  path.join(standalone, ".next", "static"),
  { recursive: true },
);

console.log("Standalone assets siap: public dan .next/static");
