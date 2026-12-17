import { createInterface, emitKeypressEvents } from "node:readline";
import { randomBytes, scryptSync } from "node:crypto";
import { writeFile, access } from "node:fs/promises";
import { stdin, stdout } from "node:process";

const file = ".env.local";
try {
  await access(file);
  console.error(
    ".env.local já existe. Preserve suas chaves e altere a configuração manualmente conforme SECURITY.md.",
  );
  process.exit(1);
} catch {
  /* New installation only. */
}
if (!stdin.isTTY)
  throw new Error(
    "Execute em um terminal interativo. A senha não deve ser passada na linha de comando.",
  );
const rl = createInterface({ input: stdin, output: stdout });
const ask = (question) =>
  new Promise((resolve) => rl.question(question, resolve));
const username = (await ask("Usuário administrador: ")).trim();
const origin =
  (await ask("Origem do site [http://127.0.0.1:5173]: ")).trim() ||
  "http://127.0.0.1:5173";
rl.close();
if (!/^[a-zA-Z0-9._-]{3,80}$/.test(username))
  throw new Error("Use 3 a 80 letras, números, pontos, hífens ou sublinhados.");
const url = new URL(origin);
if (
  url.origin !== origin ||
  !(
    url.protocol === "https:" ||
    (url.protocol === "http:" &&
      ["127.0.0.1", "localhost"].includes(url.hostname))
  )
)
  throw new Error(
    "Use uma origem HTTPS, sem barra final, ou HTTP local para desenvolvimento.",
  );
emitKeypressEvents(stdin);
function secret(prompt) {
  stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.resume();
  return new Promise((resolve) => {
    let value = "";
    function keypress(text, key) {
      if (key?.ctrl && key.name === "c") {
        stdin.setRawMode(false);
        process.exit(1);
      }
      if (key?.name === "return") {
        stdin.off("keypress", keypress);
        stdin.setRawMode(false);
        stdout.write("\n");
        resolve(value);
      } else if (key?.name === "backspace") value = value.slice(0, -1);
      else if (text && !key?.ctrl && !/[\r\n\u0000-\u001f]/.test(text))
        value += text;
    }
    stdin.on("keypress", keypress);
  });
}
const password = await secret("Senha (mínimo 14 caracteres; entrada oculta): ");
const confirmation = await secret("Confirme a senha: ");
stdin.pause();
if (password.length < 14 || password.length > 256 || password !== confirmation)
  throw new Error("As senhas devem coincidir e ter entre 14 e 256 caracteres.");
const salt = randomBytes(16).toString("hex");
const hash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
await writeFile(
  file,
  `APP_ORIGIN=${origin}\nADMIN_USERNAME=${username}\nADMIN_PASSWORD_HASH=${hash}\nDATA_ENCRYPTION_KEY=${randomBytes(32).toString("hex")}\nDATA_DIR=.data\n`,
  { flag: "wx", mode: 0o600 },
);
console.log(
  "Administrador configurado em .env.local. A senha não foi armazenada. Reinicie o servidor e acesse /admin.",
);
