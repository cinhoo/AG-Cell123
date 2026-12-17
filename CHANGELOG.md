# Atualização do catálogo AG CELL

## Melhorias

- Hero com a imagem original do usuário; superfícies translúcidas, contraste, foco visível e movimento reduzido.
- Catálogo conectado ao estoque com busca, condição, ordenação, fotos, detalhes e WhatsApp.
- Painel com login, cadastro em seções, rascunhos, publicação, edição, remoção e validação compartilhada.
- Fonte única de modelos, linhas, capacidades e cores; campos e serviços separados.
- SQLite persistente, identificadores cifrados, cookies seguros, autorização, CSRF, CSP, upload reprocessado, limites e erros controlados.
- Ferramentas legadas sem uso removidas; variáveis privadas excluídas do versionamento; documentação e testes reproduzíveis.

## Arquivos alterados

- `.gitignore`
- `README.md`
- `app/globals.css`
- `app/layout.tsx`
- `app/page.tsx`
- `next.config.ts`
- `package-lock.json`
- `package.json`
- `tsconfig.json`

## Arquivos adicionados

- `.env.example`
- `CHANGELOG.md`
- `SECURITY.md`
- `app/admin/login/page.tsx`
- `app/admin/page.tsx`
- `app/api/auth/route.ts`
- `app/api/photos/[name]/route.ts`
- `app/api/photos/route.ts`
- `app/api/products/[id]/route.ts`
- `app/api/products/route.ts`
- `app/error.tsx`
- `components/admin/dashboard.tsx`
- `components/admin/field.tsx`
- `components/admin/login-form.tsx`
- `components/admin/product-form.tsx`
- `components/storefront.tsx`
- `config/catalog.ts`
- `config/company.ts`
- `lib/api-client.ts`
- `lib/catalog.ts`
- `lib/server/database.ts`
- `lib/server/products.ts`
- `lib/server/security.ts`
- `proxy.ts`
- `public/images/hero-original.png`
- `scripts/prune-photos.mjs`
- `scripts/setup-admin.mjs`
- `tests/security.test.mjs`
- `tests/ui.mjs`

## Arquivos retirados do projeto ou do versionamento

O `.dev.vars` permanece no disco, ignorado pelo Git. Os demais arquivos abaixo pertenciam ao scaffold Vinext/Cloudflare/Drizzle sem uso na aplicação; foram substituídos pelo servidor Next.js e pela persistência em `lib/server/`. O registro da hospedagem anterior foi preservado em `.openai/hosting.json`, mas não é compatível com o novo backend Node.

- `.dev.vars`
- `app/chatgpt-auth.ts`
- `build/sites-vite-plugin.LICENSE`
- `build/sites-vite-plugin.ts`
- `cloudflare-env.d.ts`
- `db/index.ts`
- `db/schema.ts`
- `drizzle.config.ts`
- `drizzle/meta/_journal.json`
- `examples/d1/app/api/notes/route.ts`
- `examples/d1/db/schema.ts`
- `scripts/build-verified.sh`
- `scripts/execution-profile.mjs`
- `scripts/install-ci.mjs`
- `scripts/install-ci.sh`
- `scripts/install-pnpm.sh`
- `scripts/pnpm-install.mjs`
- `scripts/run-framework.mjs`
- `scripts/sites-env.mjs`
- `scripts/sites-env.sh`
- `vite.config.ts`

## Validação

Build de produção com TypeScript, ESLint, nove testes de integração de segurança e fluxo de navegador com sete larguras (375, 390, 414, 768, 1024, 1280 e 1440 px). Auditoria npm sem vulnerabilidades conhecidas ao concluir a atualização. Capturas visuais em `outputs/`, ignoradas pelo Git. Testes executam em bases temporárias e removem os registros ao terminar.

## Ativação

Execute `npm run admin:setup` em terminal interativo para criar suas credenciais. Produção requer Node.js, HTTPS, variáveis privadas e volume persistente; veja `README.md` e `SECURITY.md`. Nenhum deploy foi realizado.
