# Newroots

[Roadmap e andamento das entregas](ROADMAP.md)

Protótipo web em React e Vite para acompanhar carreira, candidaturas, grupos e planos de mudança.

Para testar com provedores reais no ambiente local, preencha apenas `GOOGLE_CLIENT_ID`, `SMTP_USER`, `BREVO_SMTP_KEY` e `MAIL_FROM` no `.env` da raiz e reinicie `npm run local`. O [guia de produção](docs/producao.md) usa um arquivo separado em servidor Linux.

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

Com Node.js 24 e Docker Compose v2, rode `npm ci` e depois `npm run local` na raiz. O comando prepara o PostgreSQL, aplica migrações e inicia a API e a interface. Em uma instalação nova, abra http://localhost:3000 e consulte as mensagens no [Mailpit](http://localhost:8025). Use Ctrl+C para encerrar a interface e a API. Os contêineres permanecem disponíveis. Para pará-los, use `docker compose --profile mail stop`.

Para preencher as chaves antes do primeiro uso, rode `npm run setup:local`. Ambos os comandos preservam um `.env` existente. Confira o [guia de acesso](docs/conta.md) e reinicie o servidor após alterações. Para um banco diferente do Compose, siga o [guia da API](docs/api.md).

| Comando na raiz | Ação |
| --- | --- |
| `npm run dev` | Inicia o frontend na porta de APP_URL local ou 5173 se ausente |
| `npm run api` | Inicia a API em http://127.0.0.1:3001 |
| `npm run db:migrate` | Aplica as migrações pendentes |
| `npm test` | Executa os testes de integração com PostgreSQL e os testes de localização e indicadores |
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

## Perfil e segurança

Em **Perfil e configurações**, edite nome, foto, apelido e até cinco tags livres. Os grupos veem esses campos. O apelido opcional usa @ seguido de 3 a 24 letras sem acentos, números ou sublinhados. Cada tag pode ter até 40 caracteres.

As candidaturas compartilhadas mantêm endereço exato, data de entrevista e observações privados por padrão. Você pode liberar cada categoria na edição. Ao mudar de grupo, as permissões extras são desativadas.

O perfil oferece verificação do e-mail, autenticação por aplicativo para contas com senha, gerenciamento de sessões e download dos dados pessoais. Consulte o [guia de segurança e privacidade](docs/seguranca.md) antes de publicar.

## Metas e conquistas

Em **Minha jornada**, defina metas pessoais. Em **Meus grupos**, abra um grupo para ver as metas coletivas. Responsáveis e administradores podem editar essas metas. As contagens pessoais incluem vagas privadas. As coletivas usam apenas as vagas atualmente compartilhadas naquele grupo.

Cada categoria tem uma medalha. Candidaturas contam todas as vagas, respostas contam as marcadas com “Sim”, entrevistas contam vagas com data ou etapa de entrevista marcada e aprovações contam as que estão em “Aprovado”. Os registros anteriores também contam. A maior meta atingida em cada categoria permanece registrada mesmo que o total diminua ou a meta seja removida. Essas medalhas são independentes do XP da jornada.

## Notificações

O sino fica no topo da área autenticada. Ative **Notificações de grupo** no perfil e salve para receber avisos de novos compartilhamentos feitos pelos demais integrantes. O aviso deixa de aparecer quando a vaga sai do grupo ou você perde o acesso.

Entrevistas nas próximas 24 horas aparecem apenas para o candidato, no horário local do dispositivo. O lembrete expira no horário da entrevista e sai ao cancelar a data ou encerrar o processo. Alterar a data cria um novo lembrete. Abra um item para consultar a vaga ou marque todos como lidos.

A central consulta a API ao abrir e a cada 30 segundos enquanto a aba está ativa. Os avisos são internos, sem envio externo de e-mail ou push. Não há chaves adicionais. Para login Google e recuperação por e-mail, veja o [guia do .env](docs/conta.md).

## Painel de indicadores

Em **Início**, escolha o grupo pelo carrossel ou selecione **Minhas candidaturas** no painel. A visão pessoal reúne todas as suas candidaturas. A coletiva considera apenas as vagas compartilhadas com o grupo ativo por integrantes atuais.

O filtro considera a data de cadastro da vaga, incluindo o dia atual no fuso local. Escolha todo o período ou os últimos 7, 30 ou 90 dias. O filtro se aplica ao painel. O mapa e os totais do carrossel mantêm seu próprio contexto.

A taxa divide o número de vagas com **Recebeu resposta?** marcado como **Sim** pelo total de candidaturas da seleção. Sem candidaturas, o painel exibe um traço. O ranking ordena por quantidade de respostas e mostra a taxa individual.

O plano de mudança mostra a proporção de integrantes atuais com pelo menos uma candidatura aprovada na cidade de destino. Também conta pessoas com candidatura e com entrevista registrada nessa cidade. Cada pessoa conta uma vez por indicador. Alterações de status, destino ou compartilhamento atualizam os números.

## Mapa e localização

Em uma candidatura, preencha cidade, UF e endereço e escolha **Localizar endereço**. Confira os resultados e selecione o local antes de salvar. Também é possível informar latitude e longitude manualmente. A busca envia somente os campos de localização ao Photon. O grupo só vê o endereço e as coordenadas quando você autoriza.

Em **Início**, filtre por UF, cidade, região e bairro. Clique nos agrupamentos para separar os pontos e nos marcadores para abrir as vagas. Sem coordenadas, alguns bairros de Curitiba, São Paulo e Florianópolis têm um ponto aproximado. Vagas sem ponto entram nos totais por bairro e ficam fora dos cálculos.

A comparação usa distância em linha reta. Com vagas de pelo menos duas pessoas, o painel avalia os centros dos pontos de cada bairro ou região informado. Ele calcula a distância média até as vagas de cada pessoa, dá peso igual a cada pessoa e destaca até três áreas. O cálculo inclui vagas próprias e compartilhadas visíveis pelos filtros. Trânsito, transporte público e aluguel ficam fora da estimativa.

Os serviços públicos [Photon](https://github.com/komoot/photon) e [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) dispensam chave para o protótipo. A disponibilidade e a cobertura variam. Confira as condições de uso antes de aumentar o volume de consultas.

## Organização do código

Dentro de `apps/web`, o frontend segue Feature-Sliced Design (FSD): `src/app` compõe a aplicação, `src/pages` contém as telas, `src/widgets` reúne blocos de interface, `src/features` contém ações do usuário, `src/entities` mantém modelos e regras do produto, e `src/shared` reúne recursos comuns.

Veja a revisão, o recorte recomendado do MVP e os limites atuais em [docs/review-arquitetura-mvp.md](docs/review-arquitetura-mvp.md).
