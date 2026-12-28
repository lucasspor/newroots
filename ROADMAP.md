# Roadmap do Newroots

**Próximo passo** — Implementar a recuperação de senha por e-mail.

A interface usa a [API](docs/api.md) e o PostgreSQL. Cada marca vale para a camada indicada.

## Base do projeto

- [x] Organizar o monorepo com npm workspaces e contratos compartilhados.
- [x] Criar a SPA em React e Vite com rotas e Feature-Sliced Design.
- [x] Seguir o tema claro ou escuro do dispositivo.
- [x] Configurar Express, PostgreSQL 16, Docker Compose e migrações SQL.
- [x] Configurar o proxy de desenvolvimento do Vite para a API.

## 1. Autenticação · Sprint 1

- [x] Criar as telas de cadastro, login e recuperação de senha.
- [x] Implementar cadastro e login por e-mail com senha protegida por scrypt na API.
- [x] Criar, consultar e encerrar sessões por cookie HttpOnly na API.
- [x] Exigir sessão nas rotas da API de grupos e candidaturas.
- [x] Integrar os formulários e o botão de saída à API, incluindo mensagens de erro.
- [x] Restaurar a sessão ao recarregar, proteger páginas privadas e tratar expiração.
- [ ] Enviar e validar links de recuperação de senha.
- [ ] Implementar acesso com Google.

## 2. Perfil · Sprint 2

- [x] Criar a tela de perfil com campos de cidade atual e destino.
- [x] Permitir prévia local da foto selecionada.
- [x] Exibir os dados da conta autenticada e salvar edições de perfil e cidades.
- [x] Armazenar a foto e recuperá-la em outros dispositivos.
- [ ] Permitir alteração de senha e exclusão da conta.

## 3. Candidaturas · Sprint 2

- [x] Criar telas de listagem, cadastro e detalhes com armazenamento local.
- [x] Iniciar cada vaga como “Candidatura enviada” na interface e na API.
- [x] Implementar criação, consulta, edição e exclusão no PostgreSQL pela API.
- [x] Registrar etapa, resposta, observações e data da entrevista na API e no formulário local.
- [x] Permitir compartilhamento com um grupo pela API e limitar edição e exclusão ao autor.
- [x] Conectar as telas ao banco pela API, incluindo exclusão e seleção de grupo.
- [ ] Manter histórico das alterações de etapa.

## 4. Grupos · Sprint 3

- [x] Criar telas de lista, criação e detalhes de grupos.
- [x] Implementar criação com cidade de destino, listagem e entrada por código na API.
- [x] Integrar criação, listagem e entrada por convite à interface.
- [ ] Gerar links de convite e permitir saída do grupo.
- [ ] Permitir gerenciar membros, permissões e destino coletivo.
- [x] Exibir as candidaturas compartilhadas e a etapa atual de cada membro.
- [ ] Exibir histórico de atividades do grupo.

## 5. Mapa e localização · Sprint 4

- [x] Exibir mapa com seleção de cidade e marcadores em bairros pré-definidos.
- [x] Mostrar a foto local nos marcadores do perfil de demonstração.
- [x] Filtrar por cidade, região e bairro na API.
- [x] Filtrar por cidade, região e bairro no mapa e na lista pessoal.
- [ ] Incluir estado nos filtros.
- [x] Identificar autores por foto ou inicial no mapa.
- [ ] Converter endereços em coordenadas.
- [ ] Agrupar marcadores próximos e calcular distâncias entre oportunidades.
- [ ] Destacar regiões convenientes para morar juntos.

## 6. Dashboard · Sprint 5

- [x] Criar carrossel de grupos, barras de candidaturas por pessoa e gráfico de respostas com dados locais.
- [x] Calcular totais por membro e ordenar por respostas na API de grupos.
- [x] Alimentar o carrossel, as barras e o ranking com dados reais do grupo.
- [ ] Calcular a taxa de retorno e filtrar por período.
- [ ] Exibir o progresso coletivo da mudança.

## 7. Gamificação e notificações · Sprint 7

- [x] Criar a tela de jornada com etapas de exemplo.
- [x] Vincular o progresso às ações reais dos participantes.
- [ ] Implementar metas individuais e coletivas e conquistas.
- [ ] Notificar o grupo sobre novas vagas e lembrar o candidato das entrevistas.

## 8. Qualidade e produção · Sprint 6

- [x] Criar testes de integração com PostgreSQL para autenticação, convites, permissões, filtros e respostas.
- [x] Validar instalação limpa, migrações, build do frontend e saúde da API.
- [x] Registrar os commits locais da API e da reorganização do monorepo.
- [ ] Publicar no GitHub os commits da API e do monorepo.
- [ ] Padronizar ESLint e Prettier e ampliar testes de interface e de ponta a ponta.
- [ ] Automatizar testes, build e publicação com GitHub Actions.
- [ ] Configurar banco de produção, backups e restauração.
- [ ] Revisar privacidade, retenção de dados e requisitos da LGPD.
- [ ] Publicar frontend e API em produção.
