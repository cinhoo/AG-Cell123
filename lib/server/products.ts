import "server-only";
import { randomUUID } from "node:crypto";
import type { Product, ProductInput, PublicProduct } from "../catalog";
import { database } from "./database";
import { decrypt, encrypt, HttpError } from "./security";

type Row = {
  id: string;
  data: string;
  private_data: string;
  updated_at: string;
};
function publicRow(row: Row): PublicProduct {
  return { ...JSON.parse(row.data), id: row.id, updatedAt: row.updated_at };
}
export function listProducts(): PublicProduct[] {
  return (
    database()
      .prepare(
        "SELECT id, data, updated_at FROM products ORDER BY updated_at DESC",
      )
      .all() as Row[]
  )
    .map(publicRow)
    .filter((p) => p.published);
}
export function adminProducts(): Product[] {
  return (
    database()
      .prepare("SELECT * FROM products ORDER BY updated_at DESC")
      .all() as Row[]
  ).map((row) => ({
    ...publicRow(row),
    ...JSON.parse(decrypt(row.private_data)),
  }));
}
export function saveProduct(
  input: ProductInput,
  id?: string,
  expectedVersion?: string,
) {
  const db = database();
  for (const photo of input.photos) {
    if (
      !db
        .prepare("SELECT name FROM photos WHERE name = ?")
        .get(photo.split("/").pop()!)
    )
      throw new HttpError(
        400,
        "Uma das fotos não foi encontrada. Envie novamente.",
      );
  }
  const { imei, internalId, ...publicData } = input;
  const previousTime = Date.parse(expectedVersion || "") || 0;
  const updatedAt = new Date(
    Math.max(Date.now(), previousTime + 1),
  ).toISOString();
  const privateData = encrypt(JSON.stringify({ imei, internalId }));
  if (id) {
    const result = db
      .prepare(
        "UPDATE products SET data = ?, private_data = ?, updated_at = ? WHERE id = ? AND updated_at = ?",
      )
      .run(
        JSON.stringify(publicData),
        privateData,
        updatedAt,
        id,
        expectedVersion || "",
      );
    if (!result.changes)
      throw new HttpError(
        409,
        "Este iPhone foi alterado ou removido. Atualize a lista antes de editar.",
      );
  } else {
    id = randomUUID();
    db.prepare("INSERT INTO products VALUES (?, ?, ?, ?)").run(
      id,
      JSON.stringify(publicData),
      privateData,
      updatedAt,
    );
  }
  return { ...input, id, updatedAt };
}
export function deleteProduct(id: string) {
  if (!database().prepare("DELETE FROM products WHERE id = ?").run(id).changes)
    throw new HttpError(404, "iPhone não encontrado.");
}
export function photoIsPublic(name: string) {
  return listProducts().some((p) => p.photos.includes(`/api/photos/${name}`));
}
