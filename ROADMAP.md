# Newroots — Validações externas pendentes

O [teste local](docs/conta.md) funciona com Mailpit e senha. A [publicação](docs/producao.md) tem configuração separada. Esta lista cobre apenas o que depende de serviços ou decisões externas.

## Contas reais

- [ ] Autorizar a origem no Google Cloud e validar cadastro, reentrada e exclusão com uma conta de teste.
- [ ] Verificar remetente e domínio no provedor SMTP. Confirmar entrega, recuperação, expiração e uso único em uma caixa real.

## Antes da abertura ao público

- [ ] Provisionar servidor Linux, DNS, portas públicas, disco criptografado, cofre e armazenamento externo. Conferir certificado público e permissões com os serviços implantados.
- [ ] Definir responsável e contato de privacidade, aprovar bases legais, contratos, transferências, prazos de retenção e textos legais com os responsáveis.
- [ ] Confirmar os agendamentos após reiniciar o servidor. Validar restauração e rotação com as chaves do cofre em ambiente isolado.
- [ ] Confirmar recebimento do alerta e ensaiar a resposta a incidentes com a equipe responsável.
