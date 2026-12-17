import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

const port = 5198;
const base = `http://127.0.0.1:${port}`;
const origin = "https://agcell.test";
let directory, child, cookie, product, photo;
const password = randomBytes(24).toString("base64url");
const salt = randomBytes(16).toString("hex");
const input = {
  model: "iPhone 16",
  line: "Pro",
  storage: 256,
  color: "Preto",
  condition: "Seminovo",
  batteryHealth: 95,
  price: 4999.9,
  stock: 2,
  photos: [],
  description: "Aparelho de teste",
  warranty: "90 dias",
  internalId: "PRIVATE-TEST-001",
  imei: "123456789012345",
  published: false,
};
async function request(
  url,
  {
    method = "GET",
    data,
    auth = false,
    origin: requestOrigin = origin,
    headers = {},
    body,
  } = {},
) {
  return fetch(base + url, {
    method,
    headers: {
      ...(method !== "GET" ? { Origin: requestOrigin } : {}),
      ...(auth ? { Cookie: cookie } : {}),
      ...(data !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: data !== undefined ? JSON.stringify(data) : body,
    redirect: "manual",
  });
}
before(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "agcell-security-"));
  child = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      windowsHide: true,
      env: {
        ...process.env,
        NODE_ENV: "production",
        DATA_DIR: directory,
        APP_ORIGIN: origin,
        ADMIN_USERNAME: "test-admin",
        ADMIN_PASSWORD_HASH: `${salt}:${scryptSync(password, salt, 64).toString("hex")}`,
        DATA_ENCRYPTION_KEY: randomBytes(32).toString("hex"),
      },
      stdio: "ignore",
    },
  );
  for (let i = 0; i < 100; i++) {
    try {
      if ((await request("/api/products")).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error("Servidor de teste não iniciou.");
});
after(async () => {
  if (child && child.exitCode === null) {
    const exited = new Promise((resolve) => child.once("exit", resolve));
    child.kill();
    await exited;
  }
  if (directory)
    await rm(directory, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 500,
    });
});

test("admin and writes reject unauthenticated access", async () => {
  const page = await request("/admin");
  assert.equal(page.status, 307);
  assert.match(page.headers.get("location"), /\/admin\/login/);
  assert.equal((await request("/api/products?admin=1")).status, 401);
  assert.equal(
    (await request("/api/products", { method: "POST", data: input })).status,
    401,
  );
  assert.equal(
    (await request("/api/photos", { method: "POST", body: "fake" })).status,
    401,
  );
  for (const method of ["PUT", "DELETE"])
    assert.equal(
      (
        await request("/api/products/11111111-1111-4111-8111-111111111111", {
          method,
          data: input,
        })
      ).status,
      401,
    );
});
test("login rejects cross-origin and incorrect credentials", async () => {
  assert.equal(
    (
      await request("/api/auth", {
        method: "POST",
        data: { username: "test-admin", password },
        origin: "https://evil.test",
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await request("/api/auth", {
        method: "POST",
        data: { username: "test-admin", password: "incorrect" },
      })
    ).status,
    401,
  );
});
test("valid login issues secure HttpOnly SameSite cookie and strict CSP", async () => {
  const response = await request("/api/auth", {
    method: "POST",
    data: { username: "test-admin", password },
  });
  assert.equal(response.status, 200);
  const setCookie = response.headers.get("set-cookie");
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /Secure/i);
  assert.match(setCookie, /SameSite=strict/i);
  cookie = setCookie.split(";")[0];
  const page = await request("/", { auth: true });
  const csp = page.headers.get("content-security-policy");
  assert.match(csp, /nonce-/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(
    csp.split("script-src")[1].split(";")[0],
    /unsafe-inline|unsafe-eval/,
  );
  assert.equal(page.headers.get("x-content-type-options"), "nosniff");
  const html = await page.text();
  assert.match(html, /nonce="[^"]+"/);
  assert.ok(!html.includes(password));
});
test("server rejects invalid values, HTML, unknown fields and forged photo paths", async () => {
  for (const patch of [
    { price: -1 },
    { price: 2.345 },
    { stock: 1.5 },
    { model: "unknown" },
    { batteryHealth: 101 },
    { batteryHealth: null },
    { description: "<script>alert(1)</script>" },
    { imei: "not-imei" },
    { published: true },
    { photos: ["https://evil.test/a.png"] },
    { role: "admin" },
  ]) {
    assert.equal(
      (
        await request("/api/products", {
          method: "POST",
          data: { ...input, ...patch },
          auth: true,
        })
      ).status,
      400,
      JSON.stringify(patch),
    );
  }
  assert.equal(
    (
      await request("/api/products", {
        method: "POST",
        data: input,
        auth: true,
        origin: "https://evil.test",
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await request("/api/products", {
        method: "POST",
        auth: true,
        data: { ...input, description: "x".repeat(35000) },
      })
    ).status,
    413,
  );
});
test("draft persists with encrypted private fields and stays out of public API", async () => {
  const response = await request("/api/products", {
    method: "POST",
    data: input,
    auth: true,
  });
  assert.equal(response.status, 201);
  product = await response.json();
  assert.equal((await (await request("/api/products")).json()).length, 0);
  const privateList = await (
    await request("/api/products?admin=1", { auth: true })
  ).json();
  assert.equal(privateList[0].imei, input.imei);
  const db = new DatabaseSync(path.join(directory, "catalog.sqlite"), {
    readOnly: true,
  });
  const row = db
    .prepare("SELECT data, private_data FROM products WHERE id = ?")
    .get(product.id);
  db.close();
  assert.ok(!JSON.stringify(row).includes(input.imei));
  assert.ok(!JSON.stringify(row).includes(input.internalId));
});
test("upload validates type, binary content and size", async () => {
  assert.equal(
    (
      await request("/api/photos", {
        method: "POST",
        auth: true,
        headers: { "Content-Type": "image/svg+xml" },
        body: "<svg/>",
      })
    ).status,
    415,
  );
  assert.equal(
    (
      await request("/api/photos", {
        method: "POST",
        auth: true,
        headers: { "Content-Type": "image/png" },
        body: "not an image",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request("/api/photos", {
        method: "POST",
        auth: true,
        headers: { "Content-Type": "image/png" },
        body: Buffer.alloc(5 * 1024 * 1024 + 1),
      })
    ).status,
    413,
  );
  const image = await readFile("public/images/hero-original.png");
  const response = await request("/api/photos", {
    method: "POST",
    auth: true,
    headers: { "Content-Type": "image/png", "X-Filename": "../../evil.png" },
    body: image,
  });
  assert.equal(response.status, 201);
  photo = (await response.json()).path;
  assert.match(photo, /^\/api\/photos\/[0-9a-f-]+\.webp$/);
  assert.equal((await request(photo)).status, 404);
  assert.equal((await request(photo, { auth: true })).status, 200);
});
test("publication strips private fields, serves photos, and prevents lost edits", async () => {
  const response = await request(`/api/products/${product.id}`, {
    method: "PUT",
    auth: true,
    headers: { "If-Unmodified-Since": product.updatedAt },
    data: { ...input, photos: [photo], published: true },
  });
  assert.equal(response.status, 200);
  const updated = await response.json();
  const publicList = await (await request("/api/products")).json();
  assert.equal(publicList.length, 1);
  assert.ok(!("imei" in publicList[0]));
  assert.ok(!("internalId" in publicList[0]));
  const html = await (await request("/")).text();
  assert.ok(!html.includes(input.imei));
  assert.ok(!html.includes(input.internalId));
  assert.equal(
    (await request(photo)).headers.get("content-type"),
    "image/webp",
  );
  assert.equal(
    (
      await request(`/api/products/${product.id}`, {
        method: "PUT",
        auth: true,
        headers: { "If-Unmodified-Since": product.updatedAt },
        data: input,
      })
    ).status,
    409,
  );
  product = updated;
});
test("delete removes the public record and revokes public photo access", async () => {
  assert.equal(
    (
      await request(`/api/products/${product.id}`, {
        method: "DELETE",
        auth: true,
      })
    ).status,
    200,
  );
  assert.equal((await (await request("/api/products")).json()).length, 0);
  assert.equal((await request(photo)).status, 404);
});
test("logout revokes the session, and login is rate-limited", async () => {
  assert.equal(
    (await request("/api/auth", { method: "DELETE", auth: true })).status,
    200,
  );
  assert.equal(
    (await request("/api/products?admin=1", { auth: true })).status,
    401,
  );
  let response;
  for (let i = 0; i < 10; i++)
    response = await request("/api/auth", {
      method: "POST",
      data: { username: "test-admin", password: "wrong" },
    });
  assert.equal(response.status, 429);
});
