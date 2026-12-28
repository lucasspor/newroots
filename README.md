# Newroots

Protótipo web em React e Vite para acompanhar carreira, candidaturas, grupos e planos de mudança.

## Estrutura do monorepo

Os pacotes usam npm workspaces e compartilham um único `package-lock.json`.

| Diretório | Responsabilidade |
| --- | --- |
| `apps/web` | SPA React e Vite com Feature-Sliced Design |
| `apps/api/src/routes` | Rotas de autenticação, grupos e candidaturas |
| `apps/api/src/db` | Conexão PostgreSQL e migrações SQL |
| `apps/api/test` | Testes de integração da API |
| `packages/contracts` | Etapas de candidatura usadas pela API e pela interface |
| `docs` | Documentação da API e revisão de arquitetura |

## Executar no computador

Use Node.js 24 e rode `npm ci` na raiz. Para o banco e a API, siga o [guia de configuração](docs/api.md). O arquivo local `.env` fica na raiz, junto de `compose.yaml`.

| Comando na raiz | Ação |
| --- | --- |
| `npm run dev` | Inicia o frontend em http://localhost:5173 por padrão |
| `npm run api` | Inicia a API em http://127.0.0.1:3001 |
| `npm run db:migrate` | Aplica as migrações pendentes |
| `npm test` | Executa os testes de integração com PostgreSQL |
| `npm run build` | Gera o frontend em `apps/web/dist` |
| `npm run preview` | Serve o build do frontend |

## Rotas

A SPA usa apenas o arquivo `apps/web/index.html`. Na hospedagem, redirecione internamente as rotas sem arquivo correspondente para esse HTML, preservando a URL.

- `/` — login
- `/criar-conta` — cadastro
- `/inicio` — página principal
- `/recuperar-senha` — recuperação de acesso
- `/candidaturas` — lista e filtros de candidaturas
- `/candidaturas/nova` — cadastrar candidatura
- `/candidaturas/:id` — detalhes e estado do processo
- `/jornada` — etapas do plano de mudança
- `/grupos` — lista e criação de grupos
- `/grupos/:id` — detalhes e atividade do grupo
- `/perfil/configuracoes` — perfil e preferências

Os dados de demonstração de grupos e candidaturas ficam no `localStorage` deste navegador. Login e cadastro ainda são apenas fluxos de interface, sem autenticação real nem compartilhamento entre usuários.

## Organização do código

Dentro de `apps/web`, o frontend segue Feature-Sliced Design (FSD): `src/app` compõe a aplicação, `src/pages` contém as telas, `src/widgets` reúne blocos de interface, `src/features` contém ações do usuário, `src/entities` mantém modelos e regras do produto, e `src/shared` reúne recursos comuns.

Veja a revisão, o recorte recomendado do MVP e os limites atuais em [docs/review-arquitetura-mvp.md](docs/review-arquitetura-mvp.md).
