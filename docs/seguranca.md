# Segurança e privacidade no Newroots

Guia de operação para a versão de teste. A publicação requer as decisões e configurações do [roadmap](../ROADMAP.md).

## Identidade e acesso

Aplique a migração 009 com `npm run db:migrate`. A confirmação de e-mail é voluntária e parte do perfil. O código vale por dez minutos. Uma nova solicitação substitui o código anterior. O login com senha permanece acessível enquanto a confirmação estiver pendente. O Google já informa se verificou o endereço.

Para contas com senha, configure uma chave estável de 32 bytes em hexadecimal na variável `TOTP_KEY`. Gere uma vez com `openssl rand -hex 32` em terminal privado. Armazene a chave em cofre independente do banco e mantenha uma cópia recuperável. Alterar a chave sem recriptografar os segredos existentes impede o uso dos respectivos autenticadores. Nunca envie chaves para o Git, logs ou o frontend.

No perfil, confirme a senha e cadastre manualmente a chave no aplicativo autenticador. O TOTP usa seis dígitos e intervalos de 30 segundos. A chave individual é protegida com AES-256-GCM. Ao confirmar, guarde os seis códigos de reserva de uso único. Só os resumos desses códigos ficam no banco. A troca e a exclusão por senha exigem o segundo fator quando ativo. Redefinir a senha por e-mail mantém o segundo fator. Perder o autenticador e todos os códigos pode impedir o acesso. A segurança de contas Google é gerenciada pelo provedor.

Em **Sessões ativas**, encerre outros acessos pela data de início. Em **Atividade de segurança**, confira os últimos 12 eventos. Os registros guardam a referência interna à conta, o tipo do evento e o horário. Não grave senha, token, endereço, e-mail ou corpo de requisição em logs de proxy e monitoramento.

## Publicação

Gere o frontend com `npm run build`. Em produção, defina `NODE_ENV=production` e `APP_URL` com a origem HTTPS exata. Inicie a API com `npm run api`. Ela serve o build da SPA e a API na mesma origem. Use um proxy TLS na mesma máquina, mantenha o Express restrito ao loopback e sobrescreva os cabeçalhos encaminhados com valores do proxy, inclusive o protocolo. Redirecione HTTP para HTTPS no proxy. A aplicação recusa HTTP em produção e inclui HSTS, política de conteúdo e proteção contra enquadramento. O Vite destina-se ao desenvolvimento.

O servidor valida a origem de gravações, o tipo JSON e a política de mesma origem do navegador. Não habilite CORS irrestrito. Configure criptografia e acesso mínimo para o volume do PostgreSQL. Para banco remoto, exija TLS com verificação do certificado. O hash de senhas e a criptografia do autenticador não cobrem os campos comuns do banco.

## Inventário e retenção

Propostas para validação pelo controlador antes da publicação, conforme a [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm).

| Dados | Finalidade e base a avaliar | Retenção |
| --- | --- | --- |
| Nome, e-mail, sessões e autenticação | Identificar a conta e prestar o serviço, art. 7º, V | Perfil até exclusão. Sessões até 7 dias. Confirmações até 10 minutos. Recuperação até 30 minutos |
| Vagas, grupos, metas e histórico | Organizar candidaturas e o plano de mudança, art. 7º, V | Até exclusão da vaga, do grupo ou da conta conforme o vínculo. Eventos coletivos podem permanecer sem referência ao usuário excluído |
| Foto, apelido, tags e campos opcionais | Personalização e compartilhamento solicitado. Avaliar necessidade contratual ou consentimento específico, art. 7º, V ou I | Até remoção ou exclusão. Desativar compartilhamento restringe visibilidade e preserva o original do titular |
| Eventos de segurança | Proteção das contas. Avaliar legítimo interesse, documentando necessidade e balanceamento, arts. 7º, IX e 10 | 90 dias ou exclusão da conta |
| Backups | Continuidade, recuperação e segurança, art. 46 | Proposta de ciclo diário por 30 dias, sujeito a validação e configuração externa |

Registros expirados são limpos na inicialização e a cada hora. A validade de códigos e sessões é conferida no uso. Ao atender solicitações de titulares, confirme a identidade, delimite o escopo, registre a decisão e preserve informações de terceiros. Permita acesso, correção, exportação e exclusão pelo perfil. Defina um canal para outras solicitações e prazos. Reaplique exclusões posteriores ao backup antes de reabrir um banco restaurado.

## Serviços externos

| Serviço | Dados envolvidos e controle |
| --- | --- |
| Photon | Endereço, bairro, cidade e estado ao acionar a busca. Há entrada manual de coordenadas |
| OpenStreetMap | IP e área dos blocos carregados no mapa. Os avatares são renderizados no navegador |
| Google Fonts e Google Identity | IP e metadados de conexão. Na autenticação, identificador, nome e e-mail verificado. Avaliar hospedar fontes localmente |
| SMTP | Destinatário e corpo da mensagem com código ou link. Restringir logs, desativar rastreio e conferir retenção do fornecedor |

Antes de usar dados reais, documente operadores, países, contratos, finalidade, suboperadores e mecanismo de transferência internacional quando aplicável. Publique os dados do controlador e um contato funcional. As páginas públicas são minutas de teste.

## Cópias de segurança

Os scripts locais usam Bash, Docker Compose, GnuPG e o PostgreSQL do projeto. Gere uma senha aleatória exclusiva em arquivo protegido fora do repositório. Não use a senha do banco nem a chave TOTP. Deixe o arquivo acessível apenas ao operador. Exemplo de execução a partir da raiz:

```sh
export BACKUP_KEY_FILE=/caminho/privado/chave-backup
scripts/backup.sh /caminho/seguro/newroots-01.gpg
scripts/check-restore.sh /caminho/seguro/newroots-01.gpg
```

O primeiro comando de backup produz um arquivo novo sem gravar o conteúdo em texto aberto. O segundo restaura em um contêiner descartável sem rede, com armazenamento em memória, e confirma a presença das tabelas e das migrações. Use apenas arquivos confiáveis. A restauração de teste não altera o banco ativo. Em produção, agende as execuções, monitore falhas, mantenha cópia externa e chave separada e defina prazos de recuperação. Teste mensalmente.

## Resposta a incidentes

1. Indique um responsável. Registre horário de conhecimento, origem do alerta, dados afetados e medidas tomadas em local restrito.
2. Contenha o incidente, revogue sessões e credenciais afetadas e preserve evidências com acesso controlado. Não encaminhe segredos por chat.
3. Avalie alcance, categorias, impacto, risco ou dano relevante aos titulares. Documente a decisão de comunicar ou não.
4. Quando exigido, o controlador deve comunicar ANPD e titulares. O prazo geral é de três dias úteis, sujeito a regras específicas. Consulte a [orientação vigente da ANPD](https://www.gov.br/anpd/pt-br/anpd/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis) e o responsável jurídico. Mantenha o registro formal do incidente separado dos logs operacionais.
5. Corrija a causa, verifique integridade, teste a recuperação, reabra gradualmente e documente as melhorias e responsáveis.
