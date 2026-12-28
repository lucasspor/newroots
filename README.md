# Newroots

[Roadmap e andamento das entregas](ROADMAP.md)

Protótipo web em React e Vite para acompanhar carreira, candidaturas, grupos e planos de mudança.

## Estrutura do monorepo

Os pacotes usam npm workspaces e compartilham um único `package-lock.json`.

| Diretório | Responsabilidade |
| --- | --- |
| `apps/web` | SPA React e Vite com Feature-Sliced Design |
| `apps/api/src/routes` | Rotas de autenticação, grupos e candidaturas |
| `apps/api/src/db` | Conexão PostgreSQL e migrações SQL |
| `apps/api/test` | Testes de integração da API |
| `packages/contracts` | UFs e etapas de candidatura usadas pela API e pela interface |
| `docs` | Documentação da API e revisão de arquitetura |

## Executar no computador

Use Node.js 24 e rode `npm ci` na raiz. Para o banco e a API, siga o [guia de configuração](docs/api.md). O arquivo local `.env` fica na raiz, junto de `compose.yaml`.

| Comando na raiz | Ação |
| --- | --- |
| `npm run dev` | Inicia o frontend em http://localhost:5173 por padrão |
| `npm run api` | Inicia a API em http://127.0.0.1:3001 |
| `npm run db:migrate` | Aplica as migrações pendentes |
| `npm test` | Executa os testes de integração com PostgreSQL e de localização |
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

Após configurar o banco, mantenha `npm run api` e `npm run dev` em terminais separados. O frontend usa a API para autenticação, perfil, grupos e candidaturas. Os registros do antigo protótipo local permanecem no navegador e não são importados. Para produção, encaminhe `/api` ao Express antes do redirecionamento da SPA.

Para compartilhar, crie um grupo, copie o link ou o código do convite nos detalhes do grupo, envie a quem vai participar e selecione o grupo na candidatura. Os membros podem ler todos os campos compartilhados. Só o autor pode editar ou excluir.

## Mapa e localização

Em uma candidatura, preencha cidade, UF e endereço e escolha **Localizar endereço**. Confira os resultados e selecione o local antes de salvar. Também é possível informar latitude e longitude manualmente. A busca envia somente os campos de localização ao Photon. O grupo escolhido vê o endereço e as coordenadas da vaga.

Em **Início**, filtre por UF, cidade, região e bairro. Clique nos agrupamentos para separar os pontos e nos marcadores para abrir as vagas. Sem coordenadas, alguns bairros de Curitiba, São Paulo e Florianópolis têm um ponto aproximado. Vagas sem ponto entram nos totais por bairro e ficam fora dos cálculos.

A comparação usa distância em linha reta. Com vagas de pelo menos duas pessoas, o painel avalia os centros dos pontos de cada bairro ou região informado. Ele calcula a distância média até as vagas de cada pessoa, dá peso igual a cada pessoa e destaca até três áreas. O cálculo inclui vagas próprias e compartilhadas visíveis pelos filtros. Trânsito, transporte público e aluguel ficam fora da estimativa.

Os serviços públicos [Photon](https://github.com/komoot/photon) e [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) dispensam chave para o protótipo. A disponibilidade e a cobertura variam. Confira as condições de uso antes de aumentar o volume de consultas.

## Organização do código

Dentro de `apps/web`, o frontend segue Feature-Sliced Design (FSD): `src/app` compõe a aplicação, `src/pages` contém as telas, `src/widgets` reúne blocos de interface, `src/features` contém ações do usuário, `src/entities` mantém modelos e regras do produto, e `src/shared` reúne recursos comuns.

Veja a revisão, o recorte recomendado do MVP e os limites atuais em [docs/review-arquitetura-mvp.md](docs/review-arquitetura-mvp.md).
