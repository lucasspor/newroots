# Newroots

Protótipo web em React e Vite para acompanhar carreira, candidaturas, grupos e planos de mudança.
## Backend

A API em Node.js e PostgreSQL está em `server/`. Consulte o [guia de configuração e rotas](docs/api.md). As telas ainda utilizam os dados de demonstração.


## Executar no computador

1. Instale o Node.js (versão 20 ou superior).
2. Extraia o ZIP e abra a pasta do projeto no terminal.
3. Instale as dependências com `npm install`.
4. Inicie a aplicação com `npm run dev`.
5. Abra o endereço indicado pelo Vite, normalmente `http://localhost:5173`.

## Rotas

A SPA usa apenas o `index.html` da raiz. Na hospedagem, redirecione internamente as rotas sem arquivo correspondente para esse HTML, preservando a URL.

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

O frontend segue Feature-Sliced Design (FSD): `src/app` compõe a aplicação, `src/pages` contém as telas, `src/widgets` reúne blocos de interface, `src/features` contém ações do usuário, `src/entities` mantém modelos e regras do produto, e `src/shared` reúne recursos comuns.

Veja a revisão, o recorte recomendado do MVP e os limites atuais em [docs/review-arquitetura-mvp.md](docs/review-arquitetura-mvp.md).
