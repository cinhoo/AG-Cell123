# Segurança da AG CELL

## Medidas implementadas

- **Autenticação:** um administrador de loja, com hash scrypt e salt aleatório, comparação em tempo constante, sem senha padrão ou segredo no JavaScript público. Configuração incompleta bloqueia o acesso.
- **Sessões:** token aleatório de 256 bits; apenas SHA-256 do token no SQLite; expiração de oito horas; cookie HttpOnly, SameSite=Strict e Secure em produção. Logout revoga a sessão. Alterar usuário/hash invalida todas as sessões existentes. Nova autenticação substitui a sessão daquele navegador.
- **Autorização:** verificada no servidor em `/admin`, em cada operação de cadastro/edição/exclusão/upload e na leitura do catálogo privado. Cabeçalhos de identidade enviados pelo cliente não são aceitos. O helper antigo que confiava em cabeçalhos ChatGPT foi removido, pois não havia integração autenticada em uso.
- **CSRF:** toda operação mutável, inclusive login/logout, exige `Origin` exatamente igual a `APP_ORIGIN`. Solicitações com `Sec-Fetch-Site: cross-site` são rejeitadas. Cookies SameSite complementam essa proteção; a API não libera CORS.
- **Validação:** esquema Zod compartilhado, tipos estritos, allowlists, limites de tamanho, preço, estoque, bateria, fotos e IMEI. Espaços excedentes são removidos, e HTML/caracteres de controle são rejeitados. Texto é renderizado pelo React sem HTML bruto. Campos extras são rejeitados. O corpo é limitado durante a leitura, inclusive sem Content-Length.
- **Injeção:** comandos SQL parametrizados. Caminhos de imagens gerados por UUID; nenhum caminho/nome fornecido pelo usuário é usado no filesystem. URLs externas de imagens não são aceitas.
- **XSS/clickjacking:** CSP com nonce aleatório por resposta, scripts `strict-dynamic`, sem `unsafe-inline`/`unsafe-eval` de script em produção; `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'`. Estilos inline permanecem permitidos para o Next/React/Radix. `unsafe-eval` somente em desenvolvimento, conforme documentação do Next. HSTS em produção, `nosniff`, política de referência e permissões restritivas.
- **Uploads:** autenticação antes da leitura; 5 MB, até 25 MP, dimensões mínimas de 200 × 200; validação MIME e formato real por decodificação; somente JPEG, PNG e WebP estáticos. Reprocessamento com Sharp para WebP de até 1800 × 1800, sem EXIF/metadados originais. SVG e arquivos falsamente identificados são rejeitados. Nome original descartado. Máximo de oito fotos por produto e 5.000 arquivos por instalação.
- **Fotos privadas:** uploads não publicados só podem ser lidos com sessão válida. Fotos publicadas são acessíveis; despublicar/remover o último produto que as referencia revoga o acesso público. Respostas sem cache evitam manter acesso público em caches controlados pela aplicação. Conteúdo já baixado por terceiros não pode ser revogado.
- **Rate limiting persistente:** dez tentativas globais de login por 15 minutos, 120 operações administrativas por minuto/sessão e 30 uploads por minuto/sessão. Os contadores ficam no SQLite e sobrevivem à reinicialização. Cabeçalhos de IP encaminhado não confiáveis são ignorados.
- **Identificadores privados:** IMEI/código interno cifrados com AES-256-GCM, IV aleatório e chave exclusivamente no servidor. Nunca enviados pela API pública, SSR público ou mensagem de WhatsApp. Módulos privados marcados `server-only`.
- **Erros:** mensagens públicas controladas; sem stack, caminhos, SQL, dados enviados ou segredos nos retornos. Logs internos de falha são genéricos. Respostas administrativas não são armazenadas em cache.
- **Minimização:** não há checkout, formulário de cliente, dados de pagamento, analytics ou banco de pedidos. Somente dados de catálogo e sessões necessárias são armazenados. O contato continua no WhatsApp por ação do visitante.

## Configuração e limites de produção

- Use HTTPS e defina a origem exata, sem barra final. Não exponha o processo de desenvolvimento. Não publique `.env*`, `.dev.vars`, bancos, cópias de segurança ou a pasta inteira do projeto.
- Restrinja permissões de leitura/escrita do volume ao usuário do serviço (ACL no Windows). Proteja discos/backups por criptografia da plataforma. A cifra do IMEI não substitui controle de acesso ao host: catálogo, sessões com hash e fotos não são cifrados no nível da aplicação.
- A conta administrativa atual tem permissão integral sobre o estoque. Para vários funcionários, adicione contas individuais, perfis, MFA e trilha de auditoria antes de compartilhar acesso.
- O limite global de login é conservador e pode causar indisponibilidade temporária sob ataque. Aplique também rate limiting por IP e proteção contra abuso no proxy/WAF de confiança. Limites de conexões, tamanho e timeout no proxy são necessários para conexões lentas e ataques volumétricos.
- Não registrar cookies, senhas, corpos das requisições de login ou IMEIs no proxy/observabilidade. Revise configurações de logs externos.
- SQLite e imagens locais requerem volume durável, uma instância e backup coordenado. Parar a aplicação para backup é a opção simples; se fizer backup online, use a API de backup do SQLite, considerando WAL. Não copie somente o arquivo principal de um banco aberto.
- Mantenha Node, Next.js, Sharp e o lockfile atualizados. `npm audit` é uma verificação de avisos conhecidos, não uma garantia de ausência de falhas. Os testes não substituem avaliação independente de segurança para produção.
- Remova dados internos quando deixarem de ser necessários. Fotos órfãs podem ser eliminadas pelo script documentado no README, com a aplicação parada.

## Credenciais anteriores e rotação

Havia um `.dev.vars` rastreado no checkout. A atualização mantém a cópia local, retira-o do índice do Git e adiciona a exclusão ao `.gitignore`. **Isso não remove dados de commits anteriores.** Se credenciais desse arquivo foram usadas ou compartilhadas, revogue/troque-as no serviço correspondente e avalie a limpeza do histórico com quem mantém o repositório. Nenhum valor foi reproduzido na documentação ou nas mensagens.

Para trocar a senha administrativa, gere novo salt/hash scrypt no servidor e atualize `ADMIN_PASSWORD_HASH` (formato descrito em `.env.example`). Uma forma segura é executar o script `setup-admin.mjs` em uma pasta temporária privada, copiar apenas usuário/hash para a configuração atual e remover a configuração temporária com cuidado. **Preserve a chave `DATA_ENCRYPTION_KEY` existente.** Reinicie o processo. As sessões antigas serão rejeitadas automaticamente.

Não troque a chave de cifra sem um procedimento de migração que decifre os registros com a chave antiga e recifre com a nova. Guarde a chave de backup separada do banco e restrinja seu acesso.

## Referências técnicas

- [CSP com nonce no Next.js](https://nextjs.org/docs/app/guides/content-security-policy)
- [SQLite nativo do Node.js](https://nodejs.org/api/sqlite.html)
- [Prevenção de CSRF — OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

`tests/security.test.mjs` verifica autenticação, autorização, CSRF, entradas malformadas, privacidade, criptografia no banco, publicação, uploads, conflitos, exclusão, logout e rate limiting. `tests/ui.mjs` exercita o fluxo no navegador e responsividade de 375 a 1440 px. Ambos usam armazenamento temporário isolado.
