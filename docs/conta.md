# Acesso ao Newroots

Com Node.js 24 e Docker Compose v2, execute `npm ci` e `npm run local` na raiz. O comando cria o `.env` se necessário, gera valores aleatórios para o banco e o segundo fator, inicia o PostgreSQL, aplica as migrações e abre os serviços em http://localhost:3000. Preserve o arquivo privado. Se já existir, os valores de autenticação externa são ignorados. Confira a configuração com `npm run auth:check`.

## Criar conta

1. Informe seu nome, um nickname único e uma senha de 8 a 128 caracteres. O nickname aceita de 3 a 24 letras sem acentos, números e sublinhado, com ou sem @.
2. Salve os cinco códigos de recuperação. Use o botão de download ou guarde-os em um gerenciador de senhas. O arquivo baixado é texto simples. Proteja-o e não compartilhe seus códigos.
3. Entre com o nickname e a senha. Se mudar o nickname no perfil, use o novo no próximo acesso. Contas com e-mail já associado também podem usá-lo para entrar.

## Recuperar a senha

Na tela inicial, escolha **Esqueceu a senha?**. Informe seu identificador, um código de recuperação e a nova senha. Cada código funciona uma vez. A operação encerra todas as sessões da conta e mantém o segundo fator ativo. Não existe envio por e-mail.

Em **Perfil e configurações → Recuperação de senha**, confirme a senha e, quando aplicável, o segundo fator para gerar outra lista. A lista anterior perde a validade. Guarde os códigos antes de sair. **Sem a senha e sem códigos, não há recuperação automática.**

## Autenticação em duas etapas

Cadastre a chave em um aplicativo compatível com TOTP. Os seis códigos de reserva do autenticador substituem o segundo fator e são diferentes dos cinco códigos de recuperação de senha. Guarde as listas separadamente.

## Contas anteriores à migração 010

Contas com senha continuam funcionando. Após entrar, gere os primeiros códigos no perfil. Links antigos de e-mail deixaram de funcionar.

Uma conta criada exclusivamente pelo login Google precisa de uma migração única. O administrador deve confirmar a identidade por canal independente antes de executar `npm run account:migrate` em terminal privado, ou `npm run account:migrate -- --production` no servidor. O comando atende somente contas antigas sem senha, encerra suas sessões e emite um código de uso único. Entregue-o em privado. O titular usa o e-mail antigo em **Esqueceu a senha?**, define a senha, entra e gera a lista pessoal no perfil. O identificador interno, as vagas e os grupos são preservados.

## Grupos e saída

Compartilhe o link ou código do grupo diretamente com os amigos. Para excluir a conta, escolha um sucessor em cada grupo com outros membros, confirme a senha, o segundo fator se houver e digite EXCLUIR. A exclusão remove os dados pessoais no banco ativo.
