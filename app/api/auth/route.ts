import { z } from "zod";
import {
  assertOrigin,
  createSession,
  destroySession,
  HttpError,
  json,
  rateLimit,
  readJson,
  safeError,
  verifyCredentials,
} from "@/lib/server/security";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    // Global limit deliberately ignores spoofable forwarding headers.
    rateLimit("login", 10, 15 * 60000);
    const input = z
      .object({
        username: z.string().trim().min(1).max(120),
        password: z.string().min(1).max(256),
      })
      .strict()
      .safeParse(await readJson(request));
    if (!input.success)
      throw new HttpError(400, "Informe usuário e senha válidos.");
    if (!(await verifyCredentials(input.data.username, input.data.password)))
      throw new HttpError(401, "Usuário ou senha inválidos.");
    await createSession();
    return json({ ok: true });
  } catch (error) {
    return safeError(error);
  }
}
export async function DELETE(request: Request) {
  try {
    assertOrigin(request);
    await destroySession();
    return json({ ok: true });
  } catch (error) {
    return safeError(error);
  }
}
