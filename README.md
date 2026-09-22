# AG CELL

Site em React, TypeScript e Tailwind CSS com início, catálogo, demanda por aparelhos, venda/troca, sobre e contato em uma página. A área da loja fica em `/admin`. Manrope e Sora são servidas localmente.

## Desenvolvimento

- Instalar: npm ci
- Executar: npm run dev
- Compilar: npm run build
- A compilação Vinext gera `dist/server` e `dist/client` para Cloudflare Workers.
- Conferir tipos: `npx tsc --noEmit`.
- Banco: D1 (`DB`); arquivos: R2 (`BUCKET`). O ambiente local em `.wrangler/state` é separado da produção.
- Ao alterar `db/schema.ts`, gere e revise migrações com `npm run db:generate`. Aplique migrações pendentes antes de iniciar o servidor. Não execute uma migração já aplicada.

## Conteúdo

- `components/catalog`: filtros, cards, galeria ampliável e detalhes.
- `components/trade`: avaliação em quatro etapas, consulta de IMEI e demandas.
- `components/admin`: login, estoque, negociações, demandas e conta.
- `src/lib/store-server.ts`: API com validação, controle de acesso e persistência.
- `src/config/company.ts`: WhatsApp 55 51 98549-1076.
- `public/images/products/sources.json`: origens das fotografias de referência.

## Banco e fluxos

Doze anúncios de demonstração são inseridos uma única vez no banco. Podem ser editados/excluídos e não são repostos automaticamente. O catálogo consulta somente anúncios disponíveis com estoque, atualizando ao recuperar foco e a cada 30 segundos. Vendidos, reservados e inativos ficam fora da seleção pública.

Solicitações e fotos são gravadas antes da confirmação. Fotos de clientes exigem sessão administrativa. Demandas permitem acompanhamento, notas internas e vínculo a um anúncio sem alterar automaticamente o estoque ou enviar mensagens. Chamadas de WhatsApp sempre dependem de clique do usuário.

## Credenciais e recuperação

Configure `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` e `AUTH_PEPPER` como segredos do servidor. `.dev.vars` é ignorado pelo Git. Não coloque senha, chave ou token no frontend. A conta inicial é criada após um login válido e exige substituição do e-mail e da senha temporários. Depois disso, a senha fica no banco; mudar o hash inicial não redefine uma conta existente.

O hash inicial usa `scrypt$salt_hex$hash_hex`, N=16384, r=8, p=5 e 32 bytes. Sessões têm oito horas de validade, cookie HttpOnly/SameSite=Strict/Secure em HTTPS e revogação ao trocar credenciais. Mutações validam a origem; login, recuperação e formulários têm limites de frequência.

A recuperação está integrada ao [Resend](https://resend.com/docs/api-reference/emails/send-email). Requer `RESEND_API_KEY` secreta, `MAIL_FROM` e `SITE_URL`. O remetente de teste `onboarding@resend.dev` só deve enviar ao endereço permitido pela conta Resend. O Gmail informado pelo proprietário é destinatário de teste, não um domínio remetente verificado. Sem a chave, a interface informa que o serviço ainda não foi ativado. Links são de uso único, expiram em 30 minutos e revogam sessões anteriores.

## IMEI gratuito

O servidor e o formulário validam 15 dígitos e o dígito verificador (Luhn). Isso não verifica procedência, fabricante, bloqueios ou originalidade.

A integração externa usa a [API TAC do IMEI Check Pro](https://imeicheckpro.com/tac-api), gratuita após [aprovação de acesso](https://imeicheckpro.com/tac-access), com limite padrão de três consultas por hora. Configure `TAC_API_KEY` como segredo. O backend envia somente o TAC (primeiros oito dígitos), compara o modelo retornado e guarda resultado e consentimento. Região, bloqueios e histórico não estão incluídos nesse serviço gratuito. Sem chave, ausência de resultado ou erro do provedor, a interface informa que não foi possível validar e mantém a avaliação manual. Nunca declara que uma consulta comprova originalidade de fábrica.

## Publicação

Use o Site existente em `.openai/hosting.json`, com os vínculos D1/R2 e migrações em `drizzle`. Configure os segredos pelo ambiente do Sites. Preserve a audiência atual: os controles públicos do app e o login da loja não alteram a privacidade externa do Site.

As licenças SIL Open Font License das fontes estão em `public/fonts/`.

