import { readFile } from "node:fs/promises";
import path from "node:path";
import { dataDirectory } from "@/lib/server/database";
import { photoIsPublic } from "@/lib/server/products";
import { json, session } from "@/lib/server/security";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(
  _request: Request,
  context: { params: Promise<{ name: string }> },
) {
  const { name } = await context.params;
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/.test(
      name,
    )
  )
    return json({ error: "Foto não encontrada." }, 404);
  try {
    if (!photoIsPublic(name) && !(await session()))
      return json({ error: "Foto não encontrada." }, 404);
    const bytes = await readFile(path.join(dataDirectory(), "photos", name));
    return new Response(bytes, {
      headers: {
        "Content-Type": "image/webp",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `inline; filename="${name}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return json({ error: "Foto não encontrada." }, 404);
  }
}
