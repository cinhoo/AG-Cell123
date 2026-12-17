# AG CELL

Catálogo de iPhones em Next.js, React e TypeScript, com painel administrativo, estoque persistente em SQLite e fotos locais. A Hero de desktop/tablet usa a imagem original fornecida pelo usuário, preservada em `public/images/hero-original.png`. A Hero mobile usa a fotografia do iPhone no bolso de jeans, separada do trecho inferior da referência fornecida; nenhuma imagem gerada foi integrada. Os textos, botões e benefícios são HTML.

## Hero responsiva

Abaixo de 768px, `components/mobile-hero.tsx` apresenta a campanha “Pare de adiar seu próximo upgrade.”. A partir de 768px, a Hero anterior permanece. A alternância é feita por CSS em `app/globals.css`, com o mesmo cabeçalho e estado de navegação. O botão mobile mantém o link de WhatsApp existente, incluindo abertura em nova aba.

Um único `picture` em `components/storefront.tsx` escolhe o asset da largura atual, sem detecção de dispositivo e sem baixar as duas fotografias ao abrir a página. As versões WebP `public/images/hero-mobile-pocket-480.webp` (aproximadamente 65 KB) e `hero-mobile-pocket-863.webp` (151 KB) preservam a proporção do recorte fotográfico. A altura mobile segue o conteúdo, com transições em gradiente nas bordas da fotografia.

## Executar localmente

Requer Node.js 22.13 ou superior (validado com Node 24) e npm.

```sh
npm ci
npm run admin:setup
npm run dev
```

Abra `http://127.0.0.1:5173`. O painel fica em `/admin`, também acessível pelo link **Acesso à loja** no rodapé.

`admin:setup` solicita usuário e senha em terminal interativo, sem exibir a senha. Cria `.env.local` com o hash da senha e uma chave aleatória de criptografia. Não existe senha padrão. O comando não sobrescreve configuração existente. Sem configuração, a vitrine funciona e a administração fica bloqueada.

Use o mesmo endereço configurado em `APP_ORIGIN`: `localhost` e `127.0.0.1` são origens diferentes. Reinicie o servidor após mudar variáveis de ambiente.

## Cadastrar e manter o catálogo

1. Entre em **Acesso à loja → Adicionar iPhone**.
2. Selecione modelo, linha, capacidade, cor e condição. Em seminovos/recondicionados, informe a bateria.
3. Preencha preço, quantidade, descrição e a garantia real do aparelho.
4. Envie até oito fotos JPG, PNG ou WebP, com até 5 MB cada. A primeira é a capa; use **Usar como capa** para trocá-la.
5. Código interno e IMEI são opcionais e privados. Não coloque IMEI, etiquetas com dados pessoais ou informações de clientes nas fotos e descrições públicas.
6. Salve como rascunho ou marque **Publicar no catálogo**. Publicação exige pelo menos uma foto.

**Editar** abre todos os campos preenchidos. **Remover** solicita confirmação. Alterações simultâneas são detectadas para impedir que uma edição antiga sobrescreva outra. Estoque zero aparece como indisponível e permite consultar reposição. Não há vendas ou pedidos fictícios: o catálogo começa vazio, e o atendimento segue pelo WhatsApp já usado pela loja.

## Organização

| Local                       | Responsabilidade                                                                                         |
| --------------------------- | -------------------------------------------------------------------------------------------------------- |
| `config/catalog.ts`         | Fonte única de modelos, linhas, capacidades, cores, estados e limites de fotos.                          |
| `config/company.ts`         | Identidade e número do WhatsApp; geração segura dos links.                                               |
| `lib/catalog.ts`            | Tipos, valores iniciais e validação compartilhada com o backend.                                         |
| `lib/server/`               | Banco, criptografia, sessões, autorização, limites e persistência. Bloqueado para importação no cliente. |
| `app/api/`                  | Login/logout, catálogo, CRUD e upload/leitura de imagens.                                                |
| `components/admin/`         | Formulário em seções, campo reutilizável, login e gestão do estoque.                                     |
| `components/storefront.tsx` | Hero, navegação, catálogo, busca, filtros, detalhes e WhatsApp.                                          |
| `app/globals.css`           | Tokens visuais, superfícies de vidro, layout responsivo e acessibilidade.                                |
| `tests/`                    | Testes de segurança e fluxo completo no navegador, com banco temporário isolado.                         |

Para adicionar opções, altere apenas `config/catalog.ts`. As opções não constituem uma lista de combinações comercialmente confirmadas: quem cadastra deve selecionar as características reais do aparelho. Renomear/remover uma opção já usada exige revisar os registros existentes.

## Verificação

```sh
npm run lint
npm run build
npm run test:security
npm run test:ui
npm audit
```

Os testes usam portas 5198 e 5199, credenciais aleatórias e bases temporárias; não alteram o estoque local. `test:ui` usa Edge headless por padrão; defina `PLAYWRIGHT_CHANNEL=chrome` para Chrome, ou ajuste o canal conforme seu ambiente. Executa o build de produção por trás de uma simulação local de proxy HTTPS, incluindo CSP, login e cookies seguros. Capturas ficam em `outputs/`. Rode novamente o build após alterar código e antes dos testes.

## Produção e dados

Esta versão **precisa de servidor Node.js**. `output: export` foi removido: publicar somente `out/` não oferece cadastro, autenticação ou persistência. O antigo registro `.openai/hosting.json` foi preservado como referência da hospedagem anterior; a configuração estática antiga não publica esta versão. Nenhum deploy foi realizado. Para retornar a um ambiente Workers/Sites será necessário portar a persistência e os uploads para serviços compatíveis.

1. Instale com `npm ci` e compile com `npm run build`.
2. Configure `APP_ORIGIN=https://seu-dominio`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `DATA_ENCRYPTION_KEY` e `DATA_DIR` no ambiente privado do servidor.
3. Use `DATA_DIR` absoluto em volume persistente, **fora da pasta pública e fora de pastas sincronizadas como OneDrive**. Não use filesystem efêmero/serverless. O desenho atual destina-se a uma instância Node; para múltiplas réplicas, migre banco, sessões, rate limiting e imagens para serviços compartilhados.
4. Execute `npm start` atrás de proxy reverso HTTPS. O servidor escuta em `127.0.0.1:5173`; o proxy deve encaminhar o domínio público a ele.
5. Limite corpo e tempo das requisições no proxy; mantenha apenas as rotas HTTP públicas, sem servir diretamente `DATA_DIR` ou a raiz do projeto.
6. Faça backup coordenado do SQLite, das fotos e da chave de criptografia em local separado. Teste a restauração. A perda da chave impede recuperar IMEIs e identificadores privados.

Para limpar fotos removidas do formulário ou de anúncios antigos, pare a aplicação e execute `npm run photos:prune`. Só elimina fotos sem referência em qualquer produto (inclusive rascunhos) e com mais de 24 horas. Em produção com variáveis injetadas, execute `node scripts/prune-photos.mjs`. Não rode a limpeza enquanto houver cadastros em andamento.

Veja [SECURITY.md](SECURITY.md) para as proteções, limites e rotação de credenciais. O inventário dos arquivos desta atualização está em [CHANGELOG.md](CHANGELOG.md).

As fontes Montserrat são locais e distribuídas sob a SIL Open Font License (`public/fonts/OFL.txt`).
