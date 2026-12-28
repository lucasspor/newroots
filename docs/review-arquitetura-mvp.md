# Revisão de código e arquitetura do MVP

## Resumo

O projeto é um protótipo React/Vite funcional para validar os fluxos de candidatura e compartilhamento. Antes da reorganização, a navegação, o estado e todas as páginas estavam concentrados em `src/main.jsx`. A estrutura agora segue Feature-Sliced Design (FSD), com páginas montando widgets e features, e regras/dados de candidatura e grupo nas respectivas entidades.

## Estrutura FSD

```text
src/
├── app/                   # inicialização, composição, rotas e estado global
├── pages/                 # telas ligadas às rotas
├── widgets/               # blocos de interface compostos e reutilizáveis
├── features/              # ações do usuário: criar candidatura e grupo
├── entities/              # modelos, regras e seletores de candidatura/grupo
└── shared/                # infraestrutura de armazenamento local
```

Dependências seguem a direção `app → pages → widgets/features → entities → shared`. Cada slice expõe uma API pública em `index.js`; consumidores não precisam conhecer seus arquivos internos.

## Achados da revisão

1. **Autenticação é apenas visual.** Entrar e criar conta levam ao painel, mas não verificam identidade, senha ou sessão. O acesso a rotas também não é protegido.
2. **Não existe backend nem compartilhamento entre usuários.** Candidaturas e grupos agora persistem no `localStorage` deste navegador. Isso mantém o protótipo após recarregar, mas não sincroniza aparelhos nem usuários e não oferece controle de acesso.
3. **Há conteúdo de demonstração hardcoded.** Nomes, atividade e alguns dados de grupo são exemplos. O convite atual copia texto, sem token ou fluxo para entrar no grupo.
4. **O mapa usa localização aproximada.** Os tiles são do OpenStreetMap, mas as posições por bairro são coordenadas demonstrativas; o formulário não geocodifica o endereço.
5. **Foto de perfil é temporária.** A prévia usa uma URL local do navegador e não é enviada nem persistida como arquivo.
6. **Validação e cobertura automatizada são limitadas.** O formulário tem validações básicas; ainda não há suíte de testes ou validação de esquema dos dados armazenados.

## Recorte recomendado para o MVP

### Essencial

- Conta e perfil com autenticação real.
- Criar, editar e consultar candidaturas com cidade, bairro, status, entrevista, resposta e observação.
- Criar grupos e associar membros com permissão por grupo.
- Painel com mapa, carrossel e comparação de respostas, calculados a partir das candidaturas salvas.

### Depois do MVP

- Jornada gamificada e pontos de XP.
- Login social, notificações e feed de atividade.
- Convites com link/token, geocodificação de endereços e análise de proximidade.

## Próximo passo técnico

Trocar o adaptador de `localStorage` por um repositório Supabase (PostgreSQL + Auth + Storage), mantendo as telas e seletores independentes do fornecedor. Antes de usuários reais, definir políticas de acesso por `group_members` e validar as operações no banco.
