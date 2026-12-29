# Newroots — Funcionalidades pendentes

## Autenticação e conta

- [ ] Configurar o SMTP de produção e confirmar a entrega do link de recuperação em uma caixa real.
- [ ] Configurar o ID do Google e validar cadastro, login e exclusão com o provedor real.

## Preparação para produção

- [ ] Configurar domínio, certificado HTTPS, proxy confiável e criptografia do volume PostgreSQL. Validar tudo no ambiente publicado.
- [ ] Armazenar TOTP_KEY e a chave dos backups em cofre de segredos separado dos dados. Testar recuperação e rotação antes da abertura.
- [ ] Agendar backups criptografados, cópia externa, descarte automático e testes periódicos de restauração.
- [ ] Definir responsável, canal de privacidade e contato para incidentes. Validar bases legais, retenção, contratos e transferências internacionais. Atualizar os textos de teste.
- [ ] Ativar alertas operacionais, simular resposta a incidentes e revisar permissões de produção.
