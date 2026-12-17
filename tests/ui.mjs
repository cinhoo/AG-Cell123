import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import { spawn } from "node:child_process";

const base = "http://127.0.0.1:5199";
const origin = "https://agcell.test";
const directory = await mkdtemp(path.join(tmpdir(), "agcell-ui-"));
const salt = randomBytes(16).toString("hex");
const password = randomBytes(24).toString("base64url");
const child = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    "5199",
  ],
  {
    windowsHide: true,
    env: {
      ...process.env,
      NODE_ENV: "production",
      DATA_DIR: directory,
      APP_ORIGIN: origin,
      ADMIN_USERNAME: "ui-admin",
      ADMIN_PASSWORD_HASH: `${salt}:${scryptSync(password, salt, 64).toString("hex")}`,
      DATA_ENCRYPTION_KEY: randomBytes(32).toString("hex"),
    },
    stdio: "ignore",
  },
);
let browser;
try {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(base + "/api/products")).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  // Simulates an HTTPS reverse proxy without opening a network service or using real credentials.
  await context.route(`${origin}/**`, async (route) => {
    const response = await route.fetch({
      url: route.request().url().replace(origin, base),
      maxRedirects: 0,
      headers: { ...route.request().headers(), host: "agcell.test" },
    });
    const headers = response.headers();
    if (headers.location)
      headers.location = headers.location
        .replace("http://agcell.test", origin)
        .replace(base, origin);
    await route.fulfill({ response, headers });
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await mkdir("outputs", { recursive: true });
  await page.goto(origin);
  await page.getByRole("button", { name: "Sobre nós" }).click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  for (const width of [375, 390, 414, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `Home overflow ${width}`,
    );
  }
  await page.screenshot({ path: "outputs/hero-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.getByRole("button", { name: "Sobre nós" }).click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.screenshot({ path: "outputs/hero-mobile.png", fullPage: true });
  // Unauthenticated /admin redirects are covered by security.test.mjs.
  await page.goto(origin + "/admin/login");
  await page.getByLabel("Usuário", { exact: true }).fill("ui-admin");
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL("**/admin");
  await page
    .getByRole("button", { name: "Adicionar iPhone", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Salvar iPhone" }).click();
  await page.getByText("Revise os campos indicados antes de salvar.").waitFor();
  await page.getByLabel("Modelo", { exact: true }).selectOption("iPhone 16");
  await page.getByLabel("Linha", { exact: true }).selectOption("Pro");
  await page.getByLabel("Condição", { exact: true }).selectOption("Seminovo");
  await page.getByLabel("Saúde da bateria (%)", { exact: true }).fill("94");
  await page.getByLabel("Preço (R$)", { exact: true }).fill("4599.90");
  await page
    .getByLabel("Código interno", { exact: true })
    .fill("QA-PRIVATE-001");
  await page.getByLabel("IMEI", { exact: true }).fill("123456789012345");
  await page
    .locator('input[type="file"]')
    .setInputFiles("public/images/hero-original.png");
  await page.getByText("Capa", { exact: true }).waitFor();
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `Form overflow ${width}`,
    );
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({
    path: "outputs/admin-form-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "outputs/admin-form-mobile.png",
    fullPage: true,
  });
  await page.getByLabel("Publicar no catálogo").check();
  await page.getByRole("button", { name: "Salvar iPhone" }).click();
  await page.getByText("iPhone salvo com sucesso.").waitFor();
  await page.reload();
  await page
    .getByRole("heading", { name: "iPhone 16 Pro", exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Editar", exact: true }).click();
  assert.equal(
    await page.getByLabel("IMEI", { exact: true }).inputValue(),
    "123456789012345",
  );
  await page.getByLabel("Preço (R$)", { exact: true }).fill("4499.90");
  await page.getByRole("button", { name: "Salvar iPhone" }).click();
  await page.getByText("iPhone salvo com sucesso.").waitFor();
  await page.goto(origin + "/#catalogo");
  await page.getByRole("button", { name: "Ver detalhes", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  assert.ok((await dialog.innerText()).includes("94%"));
  assert.ok(!(await dialog.innerText()).includes("123456789012345"));
  assert.match(
    await page
      .getByRole("link", { name: "Tenho interesse" })
      .getAttribute("href"),
    /^https:\/\/wa.me\/5551985491076\?text=/,
  );
  await page.keyboard.press("Escape");
  await page.getByLabel("Buscar iPhones", { exact: true }).fill("nonexistent");
  await page
    .getByRole("heading", { name: "Nenhum aparelho encontrado" })
    .waitFor();
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await page.getByLabel("Filtrar por condição").selectOption("Novo lacrado");
  await page
    .getByRole("heading", { name: "Nenhum aparelho encontrado" })
    .waitFor();
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  for (const width of [375, 390, 414, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `Catalog overflow ${width}`,
    );
  }
  await page.goto(origin + "/admin");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Remover", exact: true }).click();
  await page.getByText("iPhone removido.").waitFor();
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await page.waitForURL("**/admin/login");
  assert.deepEqual(errors, []);
  console.log(
    "UI aprovada: 7 larguras, menu, diálogo, login, validação, upload, cadastro, recarga, edição, busca, filtro, detalhes, WhatsApp, exclusão e logout; nenhum erro de console.",
  );
} finally {
  await browser?.close();
  if (child.exitCode === null) {
    const exited = new Promise((resolve) => child.once("exit", resolve));
    child.kill();
    await exited;
  }
  await rm(directory, {
    recursive: true,
    force: true,
    maxRetries: 3,
    retryDelay: 500,
  });
}
