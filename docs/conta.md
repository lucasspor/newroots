# Acesso e conta do Newroots

Na raiz, com Node.js 24 e Docker Compose v2, rode `npm ci` e `npm run setup:local`. O arquivo `.env` é criado somente se estiver ausente. Preserve as senhas do banco e a chave TOTP existente. A lista completa de variáveis está no [modelo sem chaves](../.env-example). Evite o prefixo VITE_ para dados privados.

Use `npm run local` para iniciar os serviços e reinicie o comando após editar o arquivo. Para testar sem provedores externos, use o login por senha e a caixa local do Mailpit. Para testar o Google, preencha somente `GOOGLE_CLIENT_ID` e confira a origem. Para entrega real, preencha `SMTP_USER`, `BREVO_SMTP_KEY` e `MAIL_FROM` para usar a Brevo.

## Conferir a configuração

Na raiz do projeto, rode `npm run auth:check`. O comando informa os nomes dos campos ausentes ou inválidos sem imprimir credenciais. A checagem do Google valida o formato do ID. A autorização da origem e a identidade só podem ser confirmadas no login real.

Use `npm run auth:check -- --smtp` para testar a conexão com o servidor configurado, incluindo autenticação quando exigida, sem enviar mensagem. O comando retorna código 1 se faltar configuração do Google, do SMTP ou da chave TOTP. O login por senha continua disponível. A tela de recuperação verifica a configuração antes de pedir o e-mail. Em caso de reenvio, aguarde um minuto e use o link mais recente.

## Senha e exclusão

Em **Perfil e configurações**, a troca exige a senha atual. A troca e a recuperação encerram as sessões da conta e invalidam links de recuperação. Contas criadas pelo Google gerenciam a senha no Google.

Para excluir, digite EXCLUIR e confirme sua senha ou sua identidade Google. Se você for responsável por um grupo com outras pessoas, escolha um sucessor entre os membros de cada grupo. O código de convite muda na transferência. Grupos sem outros participantes são removidos. A exclusão apaga perfil, sessões, vínculos e candidaturas da conta no banco ativo. As candidaturas dos demais participantes permanecem.

## Testar e-mail sem enviar mensagens reais

Use `docker compose --profile mail up -d mailpit` e configure no .env local:

```dotenv
APP_URL=http://localhost:3000
SMTP_HOST=127.0.0.1
SMTP_PORT=1025
SMTP_USER=
SMTP_PASS=
MAIL_FROM=newroots@example.org
```

Para voltar ao Mailpit, limpe também `BREVO_SMTP_KEY`. Use a origem real do Vite em APP_URL. Abra [Mailpit](http://127.0.0.1:8025) no mesmo computador para ler a mensagem solicitada em **Esqueceu a senha?**. Use apenas contas fictícias. Não exponha essa caixa de testes à internet. Pare com `docker compose --profile mail stop mailpit`.

## Entregar e-mails reais

1. Crie uma conta em um serviço SMTP, por exemplo [Brevo](https://www.brevo.com/pt/). Em **Configurações → SMTP & API → SMTP**, copie o login e selecione **Gerar uma nova chave SMTP**. [Guia da Brevo](https://help.brevo.com/hc/pt/articles/7959631848850-Criar-e-gerenciar-suas-chaves-SMTP). Verifique o remetente e autentique o domínio conforme solicitado pelo serviço.
2. Para Brevo, coloque o login SMTP em `SMTP_USER`, a chave SMTP em `BREVO_SMTP_KEY` e o endereço verificado em `MAIL_FROM`. A chave Brevo seleciona automaticamente smtp-relay.brevo.com na porta 587 com STARTTLS e tem prioridade sobre os campos genéricos. Para outro provedor, deixe `BREVO_SMTP_KEY` vazio e preencha SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS e MAIL_FROM. Desative o rastreamento de cliques para preservar o link de uso único.
3. Em produção defina NODE_ENV=production e APP_URL com a origem HTTPS pública do frontend. Encaminhe /api ao Express na mesma origem.
4. Teste com uma caixa de e-mail sob seu controle. O link expira em 30 minutos. Pedidos repetidos em menos de um minuto não geram outro envio. A resposta genérica não garante entrega. Confira os registros do provedor.

Para enviar uma única mensagem de teste, preencha `SMTP_TEST_TO` com seu próprio endereço e execute `npm run mail:test`. O comando usa a configuração SMTP atual e dispensa cadastro de uma conta. A aceitação pelo servidor indica que a mensagem foi recebida pelo provedor. Confirme a chegada na caixa de entrada. Esse campo pode ficar vazio no uso normal.

## Google

1. No [Google Cloud](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) configure a identidade do aplicativo, público e usuários de teste, se aplicável.
2. Abra [Google Auth Platform → Clientes](https://console.cloud.google.com/auth/clients) e crie uma credencial OAuth do tipo **Aplicativo da Web**. Em origens JavaScript autorizadas, cadastre a origem exata do frontend, incluindo a porta local. Para testes locais, inclua `http://localhost` e a origem com a porta usada, como `http://localhost:3000` ou `http://localhost:5173`. Em produção use HTTPS.
3. Copie o ID para GOOGLE_CLIENT_ID no .env e reinicie a API. Esse fluxo usa o botão do Google Identity Services e valida o ID token no servidor. Não precisa de segredo OAuth. Sem o ID, o botão fica oculto.
4. Teste em uma conta descartável. O primeiro login cria a conta e o próximo reutiliza o identificador Google. E-mails já usados por outra conta não são vinculados automaticamente. Na exclusão é preciso confirmar novamente a mesma conta Google.

## Validação

Rode `npm test` e `npm run build`. A suíte da API usa um esquema isolado no PostgreSQL e simula o transporte de e-mail e a verificação externa do Google. Valide a entrega e o login reais após configurar os fornecedores.
