import { readdir, readFile, writeFile, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = path.resolve("dist");
const imageExtensions = new Set([".jpg", ".jpeg"]);
const textExtensions = new Set([".js", ".css", ".html", ".json", ".svg", ".webmanifest", ".xml", ".txt"]);

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

const allFiles = await walk(root);
const images = allFiles.filter((file) => imageExtensions.has(path.extname(file).toLowerCase()) || path.basename(file) === "file_00000000e0bc8210be7857438511370d.png");
const replacements = new Map();
let originalBytes = 0;
let webpBytes = 0;

for (const input of images) {
  const output = input.replace(/\.(?:jpe?g|png)$/i, ".webp");
  const result = spawnSync("cwebp", ["-quiet", "-q", "90", "-m", "6", input, "-o", output], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`WebP conversion failed for ${path.relative(root, input)}: ${result.stderr || result.error || result.status}`);
  }
  const [sourceStat, outputStat] = await Promise.all([stat(input), stat(output)]);
  if (outputStat.size === 0) throw new Error(`Empty WebP output: ${output}`);
  originalBytes += sourceStat.size;
  webpBytes += outputStat.size;

  const oldName = path.basename(input);
  const newName = path.basename(output);
  replacements.set(oldName, newName);
  replacements.set(encodeURIComponent(oldName), encodeURIComponent(newName));
}

const textFiles = allFiles.filter((file) => textExtensions.has(path.extname(file).toLowerCase()));
for (const file of textFiles) {
  let content = await readFile(file, "utf8");
  for (const [oldName, newName] of [...replacements.entries()].sort((a, b) => b[0].length - a[0].length)) {
    content = content.split(oldName).join(newName);
  }
  // Fish portraits are selected dynamically by fish ID rather than by literal filename.
  content = content.replace(/(\/hromada-social\/assets\/fish\/[^\x60]*?)\.(?:jpe?g)(?=\x60)/gi, "$1.webp");
  await writeFile(file, content);
}

// Fail the build if any local Pages asset still points to a JPEG that is about to be removed.
for (const file of textFiles) {
  const content = await readFile(file, "utf8");
  const localJpegPattern = /\/hromada-social\/[^"'\x60\s)}]*?\.(?:jpe?g)(?=[?'"}\x60\s)]|$)/gi;
  for (const match of content.matchAll(localJpegPattern)) {
    const boundary = Math.max(content.lastIndexOf('"', match.index), content.lastIndexOf("'", match.index), content.lastIndexOf("`", match.index));
    const before = content.slice(boundary + 1, match.index);
    if (!/https?:\/\//i.test(before)) {
      throw new Error(`Unconverted local JPEG reference in ${path.relative(root, file)}: ${match[0]}`);
    }
  }
}

for (const input of images) await unlink(input);

const mb = (bytes) => (bytes / 1024 / 1024).toFixed(2);
console.log(`Converted ${images.length} JPEG files to WebP (quality 90, high visual quality).`);
console.log(`Image payload: ${mb(originalBytes)} MB -> ${mb(webpBytes)} MB (${mb(originalBytes - webpBytes)} MB saved).`);
console.log("Original JPEGs were removed from dist only; repository source images remain unchanged.");
