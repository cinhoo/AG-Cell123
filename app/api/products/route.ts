import {
  listProducts,
  adminProducts,
  saveProduct,
} from "@/lib/server/products";
import { productSchema } from "@/lib/catalog";
import { json, readJson, requireAdmin, safeError } from "@/lib/server/security";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    if (new URL(request.url).searchParams.get("admin") === "1") {
      await requireAdmin();
      return json(adminProducts());
    }
    return json(listProducts());
  } catch (error) {
    return safeError(error);
  }
}
export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    const parsed = productSchema.safeParse(await readJson(request));
    if (!parsed.success)
      return json(
        {
          error: "Revise os campos indicados.",
          fields: parsed.error.flatten().fieldErrors,
        },
        400,
      );
    return json(saveProduct(parsed.data), 201);
  } catch (error) {
    return safeError(error);
  }
}
