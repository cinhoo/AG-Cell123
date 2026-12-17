import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { catalogConfig } from "@/config/catalog";
import { database, dataDirectory } from "@/lib/server/database";
import {
  boundedBody,
  HttpError,
  json,
  rateLimit,
  requireAdmin,
  safeError,
} from "@/lib/server/security";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const user = await requireAdmin(request);
    rateLimit(`upload:${user}`, 30, 60000);
    const type = request.headers.get("content-type") || "";
    if (!(catalogConfig.acceptedPhotoTypes as readonly string[]).includes(type))
      throw new HttpError(415, "Envie imagens JPG, PNG ou WebP.");
    // Original file names are never used for paths. Binary content is decoded and re-encoded.
    const data = await boundedBody(request, catalogConfig.maxPhotoBytes);
    let output: Buffer;
    try {
      const image = sharp(data, {
        limitInputPixels: 25000000,
        animated: false,
        failOn: "warning",
      });
      const meta = await image.metadata();
      const formats: Record<string, string> = {
        jpeg: "image/jpeg",
        png: "image/png",
        webp: "image/webp",
      };
      if (
        !meta.format ||
        formats[meta.format] !== type ||
        (meta.pages || 1) > 1 ||
        !meta.width ||
        !meta.height ||
        meta.width < 200 ||
        meta.height < 200
      )
        throw new Error("Invalid image");
      output = await image
        .rotate()
        .resize({
          width: 1800,
          height: 1800,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 86 })
        .toBuffer();
    } catch {
      throw new HttpError(
        400,
        "Imagem inválida. Use JPG, PNG ou WebP estático, de 200 px a 25 megapixels.",
      );
    }
    const count = database()
      .prepare("SELECT count(*) AS total FROM photos")
      .get() as { total: number };
    if (count.total >= 5000)
      throw new HttpError(
        409,
        "Limite de fotos atingido. Solicite a limpeza de fotos sem uso.",
      );
    const name = `${randomUUID()}.webp`;
    const directory = path.join(dataDirectory(), "photos");
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await writeFile(path.join(directory, name), output, {
      flag: "wx",
      mode: 0o600,
    });
    database()
      .prepare("INSERT INTO photos VALUES (?, ?)")
      .run(name, Date.now());
    return json({ path: `/api/photos/${name}` }, 201);
  } catch (error) {
    return safeError(error);
  }
}
