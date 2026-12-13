import { mkdir, copyFile } from "node:fs/promises";
const dest = "public/press/vendor";
await mkdir(dest, { recursive: true });
for (const file of [
  "build/three.core.min.js",
  "build/three.module.min.js",
  "LICENSE",
]) {
  await copyFile(
    "node_modules/three/" + file,
    dest + "/" + file.split("/").pop(),
  );
}
