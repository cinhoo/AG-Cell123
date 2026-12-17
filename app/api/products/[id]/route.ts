import { z } from "zod";
import { productSchema } from "@/lib/catalog";
import { deleteProduct, saveProduct } from "@/lib/server/products";
import {
  HttpError,
  json,
  readJson,
  requireAdmin,
  safeError,
} from "@/lib/server/security";
type Context = { params: Promise<{ id: string }> };
export const runtime = "nodejs";
async function productId(ctx: Context) {
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success)
    throw new HttpError(400, "Identificador inválido.");
  return id;
}
export async function PUT(request: Request, ctx: Context) {
  try {
    await requireAdmin(request);
    const id = await productId(ctx);
    const version = request.headers.get("if-unmodified-since");
    const parsed = productSchema.safeParse(await readJson(request));
    if (!parsed.success)
      return json(
        {
          error: "Revise os campos indicados.",
          fields: parsed.error.flatten().fieldErrors,
        },
        400,
      );
    return json(saveProduct(parsed.data, id, version || ""));
  } catch (error) {
    return safeError(error);
  }
}
export async function DELETE(request: Request, ctx: Context) {
  try {
    await requireAdmin(request);
    deleteProduct(await productId(ctx));
    return json({ ok: true });
  } catch (error) {
    return safeError(error);
  }
}
