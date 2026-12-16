# Preparação de deploy e CD

Este documento registra o contrato de configuração para preparar o deploy do Silver Bank. Ele não habilita deploy automático nem presume que um provedor esteja conectado.

## Arquitetura identificada

- **Frontend:** aplicação React + Vite em `frontend/`. Já existe `frontend/vercel.json` com rewrite para suportar rotas do SPA. A configuração do repositório é compatível com hospedagem na Vercel, mas o vínculo do projeto e o deploy de produção precisam ser confirmados no painel do provedor.
- **Backend:** API Express + TypeScript em `backend/`, executada em Node.js e conectada ao PostgreSQL por Prisma 7.
- **Banco:** PostgreSQL. A CI valida migrations e integração com PostgreSQL 16.
- **CI:** `.github/workflows/ci.yml` executa testes, integração, TypeScript e build. Ainda não há workflow de CD neste repositório.

## Configuração de build

### Frontend

- Diretório raiz do projeto: `frontend`
- Instalação: `npm ci`
- Build: `npm run build`
- Diretório de saída: `dist`
- Variável de ambiente de build: `VITE_API_URL`, apontando para a URL pública da API com o prefixo `/api`.

Exemplo: `VITE_API_URL=https://api.seudominio.com/api`.

### Backend

- Diretório de trabalho: `backend`
- Versão de Node.js: 22 (a mesma linha principal usada pela CI para build e testes unitários)
- Instalação: `npm ci`
- Build: `npm run build`
- Inicialização atual: `npm start`
- Migrações: `npm run migrate:deploy`

O script atual de inicialização executa `migrate:deploy` antes de iniciar o servidor. Antes de ativar réplicas ou deploys com múltiplas instâncias, devemos definir o comando de release/migration do provedor para executar migrations uma única vez e separar esse passo do start da aplicação.

## Variáveis de ambiente

### Backend

| Variável | Obrigatória | Finalidade |
| --- | --- | --- |
| `DATABASE_URL` | Sim | Conexão PostgreSQL usada pela aplicação. |
| `DIRECT_URL` | Não | Conexão direta para migrations quando `DATABASE_URL` usar pooler. |
| `JWT_SECRET` | Sim | Segredo de assinatura dos tokens JWT. Deve ser forte, aleatório e exclusivo por ambiente. |
| `FRONTEND_URL` | Sim para recuperação de senha | URL pública do frontend usada nos links de recuperação de senha. |
| `CORS_ORIGIN` | Sim em produção | Lista de origens permitidas, separadas por vírgula, sem caminhos. |
| `PORT` | Não | Porta HTTP; o provedor normalmente injeta esse valor. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | Para e-mail | Credenciais e parâmetros do serviço SMTP. |

Nunca armazenar valores reais, tokens, senhas ou strings de conexão no Git. Configurar segredos no painel do provedor ou em GitHub Environments/Secrets, conforme o fluxo escolhido.

### Frontend

| Variável | Obrigatória | Finalidade |
| --- | --- | --- |
| `VITE_API_URL` | Sim em produção | URL pública da API, incluindo `/api`. |

Variáveis `VITE_*` são incorporadas ao bundle do navegador e não podem conter segredos.

## Health checks e banco

- Endpoint de liveness existente: `GET /api/health`.
- Endpoint de diagnóstico do banco existente: `GET /api/database`. Ele executa uma consulta ao PostgreSQL e retorna status da conexão.
- O endpoint de diagnóstico do banco não deve ser usado como endpoint público de monitoramento sem revisão de segurança e política de exposição.
- O health check de produção deve validar a disponibilidade da aplicação; a estratégia de readiness com dependência do banco será definida junto ao provedor.

## Ordem segura de implantação

1. Provisionar PostgreSQL e configurar backups, retenção e acesso restrito.
2. Configurar as variáveis do backend e validar conectividade.
3. Executar migrations com `npm run migrate:deploy` em um passo controlado de release.
4. Fazer build e deploy do backend.
5. Validar health check e logs.
6. Configurar `VITE_API_URL` no frontend e publicar o frontend.
7. Validar CORS, autenticação, recuperação de senha e fluxos principais.
8. Manter rollback da aplicação separado de rollback de schema; migrations destrutivas exigem estratégia expand/contract.

## Decisões pendentes antes de ativar CD

- Confirmar o projeto/conta Vercel e os domínios oficiais do frontend.
- Definir o provedor do backend (ou confirmar um já existente) e seu ambiente de produção.
- Definir o provedor PostgreSQL, URL pooled/direct e política de backups.
- Cadastrar secrets e variáveis nos ambientes de produção.
- Definir domínio público da API e origens CORS definitivas.

Até essas decisões serem confirmadas, nenhuma automação fará deploy de produção.
