import { DatabaseSync } from "node:sqlite";
import { unlink } from "node:fs/promises";
import path from "node:path";
// Run with the application stopped so publication cannot race against pruning.
const root = path.resolve(process.env.DATA_DIR || ".data");
const db = new DatabaseSync(path.join(root, "catalog.sqlite"));
const referenced = new Set(
  db
    .prepare("SELECT data FROM products")
    .all()
    .flatMap((row) =>
      JSON.parse(row.data).photos.map((photo) => photo.split("/").pop()),
    ),
);
const stale = db
  .prepare("SELECT name FROM photos WHERE created_at < ?")
  .all(Date.now() - 24 * 3600000)
  .filter((row) => !referenced.has(row.name));
let removed = 0;
for (const { name } of stale) {
  if (!/^[0-9a-f-]{36}\.webp$/.test(name)) continue;
  await unlink(path.join(root, "photos", name)).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  db.prepare("DELETE FROM photos WHERE name = ?").run(name);
  removed++;
}
db.close();
console.log(
  `${removed} fotos sem referência, com mais de 24 horas, removidas.`,
);
