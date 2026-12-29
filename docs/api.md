# API do Newroots

Consulte também [Configuração de e-mail, Google e exclusão](conta.md).

## Ambiente local

Use Node.js 24 e Docker Compose v2. Na raiz do repositório, rode `npm ci`. Se ainda não existir um arquivo `.env`, copie `.env.example` para `.env` e substitua as duas ocorrências da senha pela mesma sequência aleatória, gerada por exemplo com `openssl rand -hex 24`. Mantenha esse arquivo fora do Git.

```sh
docker compose up -d --wait
npm run db:migrate
npm run api
```

O PostgreSQL 16 usa a porta local 5433 e o volume pgdata. O comando `docker compose down` preserva o volume. Para usar um PostgreSQL já existente, aponte DATABASE_URL para um banco dedicado e pule o Docker. As migrações SQL numeradas em `apps/api/src/db/migrations` são aplicadas uma única vez em ordem alfabética.

Em outro terminal, rode `npm run dev`. O Vite encaminha /api para http://127.0.0.1:3001. Se mudar PORT ou APP_URL, reinicie a API e o Vite. A configuração do proxy usa PORT automaticamente. As páginas React usam o cookie de sessão da API. Os dados de demonstração antigos não são importados. Para validar as rotas, use `npm run test:api` no banco de desenvolvimento. Os testes criam e removem um esquema exclusivo.

## Rotas

`GET /api/public/contact` devolve apenas o nome do controlador e o e-mail público quando ambos estão configurados. `GET /api/health` verifica a conexão com a tabela de usuários.

Use o prefixo `/api`. Envie JSON com `Content-Type: application/json` nas escritas, inclusive `{}` ao sair ou excluir. Cadastro e login enviam um cookie HttpOnly de sessão, válido até o navegador encerrar a sessão ou por no máximo sete dias. Para produção, use HTTPS, NODE_ENV=production e encaminhe /api na mesma origem antes das rotas da SPA.

| Método | Caminho | Uso |
|---|---|---|
| GET | /goals | Retorna metas e recordes pessoais e dos grupos atuais |
| PUT | /goals | Define metric e target. Envie groupId para metas coletivas |
| GET | /notifications | Avisos do usuário. Informe zone com o fuso IANA do dispositivo |
| PATCH | /notifications/read | Marca de 1 a 100 ids visíveis como lidos, usando o mesmo parâmetro zone |
| GET | /auth/security | Sessões ativas e eventos recentes da própria conta |
| DELETE | /auth/sessions/:id | Encerra outra sessão da mesma conta |
| POST | /auth/verification | Envia código de verificação ao e-mail da conta |
| POST | /auth/verification/confirm | Confirma code de seis dígitos |
| POST | /auth/totp/start | Exige password e fornece chave manual por dez minutos |
| POST | /auth/totp/enable | Confirma password e code e gera códigos de reserva |
| POST | /auth/totp/disable | Confirma password e code |
| GET | /auth/export | Baixa os dados da conta em JSON |
| GET | /health | Verifica conexão e tabela de usuários |
| POST | /auth/register | name, email, password de 8 a 128 caracteres |
| POST | /auth/login | email, password |
| GET | /auth/me | Usuário atual |
| PATCH | /auth/me | Envie name, city, destination, notifications (booleano) e photo (vazio ou JPEG em data URL de até 55.000 caracteres). Opcionais nickname e tags (até cinco textos de até 40 caracteres) |
| PATCH | /auth/password | currentPassword e password. Encerra todas as sessões |
| GET | /auth/recovery/config | Indica se o envio está configurado pelo campo enabled. Não testa a conexão. |
| POST | /auth/forgot-password | email. Solicita um link de uso único |
| POST | /auth/reset-password | token e password. Encerra todas as sessões |
| GET | /auth/google/config | ID público do cliente e nonce quando habilitado |
| POST | /auth/google | credential do Google Identity Services |
| DELETE | /auth/me | confirmation igual a EXCLUIR, password ou credential e transfers com IDs de grupo e sucessor |
| POST | /auth/logout | Revoga a sessão |
| GET | /groups | Grupos do usuário, membros e totais de candidaturas e respostas por pessoa |
| POST | /groups | name, city. O criador recebe inviteCode |
| POST | /groups/preview | Recebe inviteCode e mostra nome e destino antes de entrar |
| POST | /groups/join | Entra pelo inviteCode atual. Repetir a entrada não duplica o membro |
| POST | /groups/:id/invite | Substitui o convite atual |
| PATCH | /groups/:id | Altera city |
| PATCH | /groups/:id/members/:userId | Define role como admin ou member |
| DELETE | /groups/:id/members/:userId | Remove outro participante |
| POST | /groups/:id/leave | Recebe {} para participantes, successorId para o responsável ou close igual a true para encerrar um grupo individual |
| GET | /groups/:id/activity | Retorna items e next. Use before com o valor de next para consultar a página seguinte |
| GET | /applications | Candidaturas próprias. Com scope=visible, inclui vagas compartilhadas com o usuário. Com groupId, lista as compartilhadas naquele grupo |
| POST | /applications/locate | Pesquisa um endereço brasileiro sem gravar a vaga |
| POST | /applications | Exige role, company, city. Começa como Candidatura enviada |
| GET | /applications/:id | Detalhes para o autor e membros do grupo selecionado |
| GET | /applications/:id/history | Histórico de etapas em ordem decrescente, disponível para quem pode consultar a candidatura |
| PATCH | /applications/:id | Atualiza campos enviados pelo autor |
| DELETE | /applications/:id | Exclusão pelo autor |

Na criação, também são aceitos url HTTP ou HTTPS, neighborhood, region, notes, interviewDate e groupId. Cada candidatura pode ser compartilhada com um grupo por vez. O grupo vê endereço e coordenadas somente com `shareAddress`, a data da entrevista com `shareInterview` e notas gerais e da resposta com `shareNotes`. São booleanos com valor inicial falso. A troca ou remoção do grupo revoga as três permissões. Envie groupId nulo para tornar a candidatura privada. A entrevista usa o horário local informado, sem conversão de fuso. Envie null para removê-la.

O PATCH também aceita responseState (sim ou nao), responseNote e status (Candidatura enviada, Em análise, Entrevista marcada, Aprovado, Reprovado ou Desisti). A resposta é independente da etapa.

## Exemplo no console do navegador com o Vite aberto

Use uma conta de teste nova. O navegador envia o cookie automaticamente.

```js
async function api(path, method = "GET", body) {
  const response = await fetch("/api" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  if (response.status === 204) return
  const data = await response.json()
  if (!response.ok) throw Error(data.error)
  return data
}

await api("/auth/register", "POST", {
  name: "Ana", email: "ana@example.org", password: crypto.randomUUID()
})
const vaga = await api("/applications", "POST", {
  role: "Desenvolvedora", company: "Exemplo", city: "São Paulo",
  region: "Sul", neighborhood: "Moema"
})
await api("/applications/" + vaga.id, "PATCH", {
  status: "Entrevista marcada", interviewDate: "2027-05-13T14:00",
  responseState: "sim", responseNote: "Conversa com RH"
})
const filtros = new URLSearchParams({
  city: "São Paulo", region: "Sul", neighborhood: "Moema"
})
console.log(await api("/applications?" + filtros))
```

Os filtros são cumulativos e usam igualdade exata. Use `GET /applications?uf=SP` para restringir por estado. A migração 006 adiciona `uf` (sigla brasileira em maiúsculas ou vazio), `address` (até 200 caracteres), `latitude` e `longitude`. Envie as duas coordenadas juntas em graus decimais ou ambas nulas. Alterar endereço, bairro, cidade ou UF sem enviar coordenadas limpa o ponto antigo.

A rota autenticada `POST /applications/locate` recebe `address` e `city` obrigatórios e aceita `uf` e `neighborhood`. Consulta o Photon e devolve uma lista de candidatos com `label`, `latitude` e `longitude` na cidade indicada. A lista pode vir vazia. Confirme a escolha e envie o par de coordenadas ao criar ou editar a candidatura. O serviço retorna 429 acima de 12 buscas por usuário por minuto e 503 se a consulta externa falhar.

## Histórico de etapas

O PostgreSQL registra a criação e as mudanças de etapa na mesma transação da candidatura. Salvar a mesma etapa ou editar outros campos não cria um evento. Cada item traz `id`, `type`, `previousStatus`, `status` e `recordedAt`. A interface mostra as datas no fuso do dispositivo.

- `created` registra a etapa inicial de uma nova candidatura.
- `baseline` registra a etapa conhecida quando a migração foi aplicada. A data corresponde ao início do histórico, pois a data da mudança original é desconhecida.
- `changed` registra a transição entre duas etapas.

Ao compartilhar a vaga, o grupo atual pode ler todo o histórico. Tornar a vaga privada revoga esse acesso. Excluir a candidatura apaga também o histórico.

## Grupos e privacidade

O responsável (`owner`) gerencia membros e permissões. Responsável e administradores (`admin`) podem alterar o destino e compartilhar ou renovar o convite. Todos os participantes, inclusive membros (`member`), podem compartilhar suas próprias vagas e consultar as atividades. Quem recebe um link `/grupos#convite=...` precisa se autenticar e confirmar a entrada. O link e o código dão o mesmo acesso e são substituídos na renovação, saída, remoção ou rebaixamento de um administrador.

Ao sair ou ser removido, o participante conserva suas candidaturas e os históricos pessoais. As vagas desse grupo tornam-se privadas. O último responsável precisa confirmar o encerramento se estiver sozinho ou indicar um sucessor se houver outros membros.

O histórico registra eventos a partir da migração 005 em páginas de 30. Não inclui entrevistas nem anotações. Ao apagar, mover ou parar de compartilhar uma vaga, os eventos dessa vaga saem do histórico do grupo anterior.

## Metas e notificações

A migração 007 usa PostgreSQL 15 ou superior. Em `PUT /goals`, envie `metric` igual a `applications`, `responses`, `interviews` ou `approvals`. O campo `target` aceita um inteiro de 1 a 10000 ou `null` para remover a meta sem apagar a conquista. Apenas administradores e responsáveis podem alterar metas coletivas. A consulta devolve `current` para o total atual, `best` para a maior meta atingida e `earnedAt` para a data da conquista.

A migração 008 cria avisos de compartilhamento para os integrantes com a preferência ativa no momento da ação, exceto o autor. A entrevista usa a data local já cadastrada e o fuso da consulta, com UTC como padrão. Por exemplo, use `GET /notifications?zone=America%2FSao_Paulo` e envie `{"ids":["<uuid>"]}` para `PATCH /notifications/read?zone=America%2FSao_Paulo`. A leitura é individual e persistente.

Com segundo fator ativo, envie `code` no login com senha (428 se ausente), na alteração de senha e ao excluir a conta. O código pode ser TOTP ou de reserva. Veja o [guia de segurança](seguranca.md).
