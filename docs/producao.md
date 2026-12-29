# Publicação do Newroots

Para testar Google e Brevo no computador use o [guia local](conta.md). O procedimento abaixo se destina a uma instalação nova em servidor Linux dedicado. A publicação abre o aplicativo ao público. Não compartilhe o host com o ambiente local, que usa as mesmas portas. A implantação não transfere dados locais.

## Recursos do servidor

- Use Node.js 24, npm, Docker com Compose v2, Bash, GnuPG, util-linux e systemd. Use um usuário de serviço sem privilégios de root, com permissão para Docker e systemd de usuário. O acesso ao Docker é privilegiado. Ative o linger desse usuário para os agendamentos sobreviverem ao logout. Garanta o início do Docker no boot e a montagem dos volumes antes dos contêineres.
- Aponte o DNS do domínio para o servidor. Libere TCP 80 e 443 para o Caddy. A aplicação e o PostgreSQL usam 3001 e 5433 em loopback. A API confia no proxy local, portanto restrinja o acesso ao host.
- Reserve um diretório de dados do PostgreSQL em volume Linux criptografado com dm-crypt, um diretório de backup local e uma montagem externa independente. Crie esses diretórios separados do código e do cofre. A verificação usa findmnt e lsblk. Outros tipos de criptografia, inclusive de provedores de nuvem, podem não ser reconhecidos. O comando nunca formata discos.
- Mantenha uma cópia versionada dos segredos em cofre separado. O diretório privado local serve para execução. Ele não substitui a cópia de recuperação. Restrinja seu acesso ao usuário de serviço.

## Preparar a configuração

Execute `npm ci` e `npm run production:setup` no projeto. O segundo comando gera quatro chaves aleatórias em arquivos independentes e um arquivo `production.env` em `~/.config/newroots`. Para outro diretório privado, exporte `NEWROOTS_CONFIG` antes dos comandos. O diretório usa modo 700 e os arquivos usam 600. A inicialização preserva arquivos existentes.

| Campos em production.env | Preenchimento |
| --- | --- |
| APP_URL | Origem HTTPS pública sem caminho ou porta especial. Autorize a mesma origem no Google. |
| GOOGLE_CLIENT_ID | ID do cliente Web do Google |
| SMTP_USER, BREVO_SMTP_KEY, MAIL_FROM | Login SMTP, chave SMTP e remetente autorizado da Brevo |
| SMTP_TEST_TO | E-mail opcional para o envio de teste |
| ALERT_EMAIL | Destinatário interno dos avisos de falha |
| DATA_CONTROLLER, PRIVACY_EMAIL | Identificação e contato públicos para privacidade e incidentes |
| LEGAL_REVIEW_DATE | Data da revisão efetiva em AAAA-MM-DD |
| LEGAL_BASES, INTERNATIONAL_TRANSFERS | Textos públicos aprovados sobre finalidades, bases e transferências. Use aspas em valores que contenham #. |
| PG_DATA_DIR, BACKUP_DIR, BACKUP_COPY_DIR | Caminhos absolutos do banco, da pasta local e do ponto de montagem externo |
| BACKUP_RETENTION_DAYS | Prazo aprovado em dias inteiros positivos. Após verificar a restauração, a rotina remove cópias automáticas vencidas dos dois destinos. |
| TOTP_NEXT_KEY | Deixe vazio durante uso normal. Reserve para manutenção. |

O arquivo `database` contém a senha administrativa do PostgreSQL. O arquivo `runtime` contém a senha do usuário restrito da API. O arquivo `totp` protege os autenticadores cadastrados. O arquivo `backup` protege os backups. Preserve as versões correspondentes enquanto houver cópias que dependam delas. O arquivo derivado `api` contém segredos e é recriado a cada publicação.

## Validar e publicar

1. Execute `npm run production:check` para conferir a configuração, os volumes, o systemd, o Compose e a conexão SMTP. A checagem não envia mensagem. O formato do texto jurídico é verificado, mas a aprovação depende do responsável.
2. Se desejar, defina SMTP_TEST_TO e execute `npm run production:mail`. Confirme o recebimento e teste cadastro, login e recuperação com e-mail e Google no ambiente de homologação.
3. Após autorizar a exposição pública, execute `npm run production`. O comando compila o frontend, prepara o banco e as permissões, cria os agendamentos, inicia API e Caddy e consulta a saúde por HTTPS. O Caddy solicita e renova o certificado automaticamente. Se houver falha após a inicialização, os serviços podem permanecer ativos. Verifique DNS e logs antes de tentar novamente.
4. Confira `npm run production:health`, `npm run production:backup` e `systemctl --user list-timers 'newroots-*'`. A cada dez minutos a rotina verifica a API e as permissões do banco. Às 03h15 no horário do servidor o backup é criptografado, copiado, comparado e restaurado em PostgreSQL temporário sem rede. Mantenha memória suficiente para o teste. Revise os registros com `journalctl --user -u newroots-backup.service -u newroots-health.service`.
5. Execute `npm run production:drill` apenas com a equipe avisada. O comando envia uma simulação para ALERT_EMAIL. Registre o tempo de resposta e siga o [plano de incidentes](seguranca.md). Monitore também por fora do servidor, porque uma queda total ou falha de SMTP pode impedir os avisos.

## Manutenção

Para atualizar chaves de provedores, altere production.env e repita a publicação. Para manutenção do TOTP, faça backup e teste em uma cópia isolada. Preencha TOTP_NEXT_KEY com 32 bytes aleatórios em hexadecimal, execute `npm run production:rotate` para simular e pare a API antes de aplicar `npm run production:rotate -- --apply`. Após sucesso, atualize o arquivo privado `totp` com a nova chave, limpe TOTP_NEXT_KEY, atualize o cofre e republique. Para os backups, preserve a chave antiga no cofre antes de substituir o arquivo `backup` e valide uma restauração com cada versão.
