import "server-only";
import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { database } from "./database";

const scryptAsync = promisify(scrypt);
export const sessionCookie = "agcell_session";
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const credentialVersion = () =>
  digest(`${process.env.ADMIN_USERNAME}:${process.env.ADMIN_PASSWORD_HASH}`);
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function configured() {
  const origin = process.env.APP_ORIGIN;
  try {
    const url = new URL(origin || "");
    return Boolean(
      process.env.ADMIN_USERNAME &&
      /^[0-9a-f]{32}:[0-9a-f]{128}$/.test(
        process.env.ADMIN_PASSWORD_HASH || "",
      ) &&
      /^[0-9a-f]{64}$/.test(process.env.DATA_ENCRYPTION_KEY || "") &&
      url.origin === origin &&
      (url.protocol === "https:" ||
        (process.env.NODE_ENV !== "production" &&
          ["localhost", "127.0.0.1"].includes(url.hostname))),
    );
  } catch {
    return false;
  }
}
export function assertOrigin(request: Request) {
  if (!configured())
    throw new HttpError(
      503,
      "A administração ainda precisa ser configurada no servidor.",
    );
  if (
    request.headers.get("origin") !== process.env.APP_ORIGIN ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    throw new HttpError(403, "Origem da solicitação não permitida.");
}
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const db = database();
  db.prepare("DELETE FROM rate_limits WHERE resets_at < ?").run(now);
  const row = db
    .prepare(
      "INSERT INTO rate_limits (key, count, resets_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count",
    )
    .get(key, now + windowMs) as { count: number };
  if (row.count > max)
    throw new HttpError(
      429,
      "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
    );
}
export async function session() {
  if (!configured()) return null;
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const hash = digest(token);
  const db = database();
  db.prepare(
    "DELETE FROM sessions WHERE expires_at <= ? OR credential_version != ?",
  ).run(Date.now(), credentialVersion());
  return db
    .prepare("SELECT token_hash FROM sessions WHERE token_hash = ?")
    .get(hash)
    ? hash
    : null;
}
export async function requireAdmin(request?: Request) {
  const hash = await session();
  if (!hash) throw new HttpError(401, "Sua sessão expirou. Entre novamente.");
  if (request) {
    assertOrigin(request);
    rateLimit(`admin:${hash}`, 120, 60000);
  }
  return hash;
}
export async function verifyCredentials(username: string, password: string) {
  const [salt, expected] = process.env.ADMIN_PASSWORD_HASH!.split(":");
  const key = (await scryptAsync(password, salt, 64)) as Buffer;
  const expectedUser = digest(process.env.ADMIN_USERNAME!);
  return (
    timingSafeEqual(key, Buffer.from(expected, "hex")) &&
    timingSafeEqual(Buffer.from(digest(username)), Buffer.from(expectedUser))
  );
}
export async function createSession() {
  const token = randomBytes(32).toString("hex");
  const db = database();
  // Rotation invalidates the cookie currently held by this browser.
  const previous = await session();
  if (previous)
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(previous);
  db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(
    digest(token),
    Date.now() + 8 * 3600000,
    credentialVersion(),
  );
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 8 * 3600,
  });
}
export async function destroySession() {
  const hash = await session();
  if (hash)
    database().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hash);
  (await cookies()).delete(sessionCookie);
}
export async function boundedBody(request: Request, max: number) {
  if (Number(request.headers.get("content-length")) > max)
    throw new HttpError(413, "Arquivo ou formulário muito grande.");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "Solicitação vazia.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw new HttpError(413, "Arquivo ou formulário muito grande.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
export async function readJson(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new HttpError(415, "Envie um formulário JSON.");
  const body = await boundedBody(request, 32000);
  try {
    return JSON.parse(body.toString("utf8")) as unknown;
  } catch {
    throw new HttpError(400, "Formulário inválido.");
  }
}
export function encrypt(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(
    "aes-256-gcm",
    Buffer.from(process.env.DATA_ENCRYPTION_KEY!, "hex"),
    iv,
  );
  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);
  return [iv, cipher.getAuthTag(), encrypted]
    .map((part) => part.toString("base64"))
    .join(".");
}
export function decrypt(value: string) {
  const [iv, tag, data] = value
    .split(".")
    .map((part) => Buffer.from(part, "base64"));
  const cipher = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(process.env.DATA_ENCRYPTION_KEY!, "hex"),
    iv,
  );
  cipher.setAuthTag(tag);
  return Buffer.concat([cipher.update(data), cipher.final()]).toString("utf8");
}
export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export function safeError(error: unknown) {
  if (error instanceof HttpError)
    return json({ error: error.message }, error.status);
  // Never send SQL, paths, submitted data, cookies or stack traces to clients/logs.
  console.error("AG CELL: operação interna falhou.");
  return json({ error: "Não foi possível concluir. Tente novamente." }, 500);
}
