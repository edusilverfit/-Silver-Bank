# Preparação de deploy e CD

Este documento descreve a configuração planejada para o Silver Bank. A preparação no repositório não cria serviços, não cadastra segredos e não publica ambientes.

## Arquitetura-alvo

- **Frontend:** React + Vite em `frontend/`, mantendo a Vercel como hospedagem planejada.
- **Backend:** API Express + TypeScript em `backend/`, hospedada no Railway.
- **Banco:** PostgreSQL gerenciado no Railway.
- **CI:** `.github/workflows/ci.yml` valida backend, PostgreSQL, TypeScript, testes frontend e build. O deploy permanece separado da CI.

O monorepo deve ter serviços independentes. O serviço Railway do backend deve usar `/backend` como Root Directory. O frontend continua sendo publicado pela Vercel a partir de `/frontend`.

## Serviço Backend no Railway

Configuração inicial prevista para o serviço conectado ao repositório GitHub:

| Configuração | Valor |
| --- | --- |
| Source | Repositório `edusilverfit/-Silver-Bank`, branch `main` |
| Root Directory | `/backend` |
| Builder | Railpack (detecção padrão) |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Start Command | `npm start` |
| Healthcheck Path | `/api/health` |
| Replicas iniciais | 1 |

O backend já escuta em `0.0.0.0` e usa `process.env.PORT`, conforme esperado por um serviço web Railway. O build compila TypeScript para `backend/dist`; o script de start executa as migrations e inicia `dist/src/server.js`.

**Importante sobre migrations e escala:** atualmente `npm start` executa `npm run migrate:deploy` antes de iniciar o servidor. Isso é adequado apenas para a primeira preparação com uma réplica. Antes de habilitar múltiplas réplicas ou concorrência de deploys, devemos separar migrations do start e executá-las uma única vez em um passo de pre-deploy/release. Não configurar um segundo comando de migration em paralelo enquanto o start ainda executa migrations, pois isso duplicaria a execução. A separação exige também garantir que o Prisma CLI esteja disponível no ambiente em que o comando de release roda.

Não adicionamos `railway.toml` ou `railway.json`: a documentação atual do Railway marca Config as Code como depreciado para novos serviços e recomenda a abordagem atual de Infrastructure as Code. Para este repositório conectado diretamente via GitHub, a configuração inicial deve ser aplicada nas configurações do serviço Railway, evitando introduzir um arquivo legado que não será aceito por novos serviços.

## PostgreSQL no Railway

1. Criar um serviço PostgreSQL no mesmo projeto e ambiente do backend.
2. Usar a conexão privada entre os serviços sempre que possível.
3. Definir `DATABASE_URL` do backend como referência à variável de conexão do serviço PostgreSQL, sem copiar credenciais para o repositório.
4. Se for usado pooler para conexões da aplicação, configurar `DIRECT_URL` com a conexão direta para operações Prisma/migrations. O arquivo `backend/prisma7.config.ts` usa `DIRECT_URL || DATABASE_URL` para o datasource.
5. Configurar backups automáticos, retenção e, conforme o plano, recuperação point-in-time. Fazer um teste real de restauração antes de tratar o banco como pronto para produção.

Começar com uma única réplica de backend. Não ativar alta disponibilidade, pooling adicional ou réplicas sem dimensionar conexões e validar o comportamento transacional do Prisma.

## Variáveis do Backend

Cadastrar no serviço Railway, nunca no Git:

| Variável | Obrigatória | Finalidade |
| --- | --- | --- |
| `DATABASE_URL` | Sim | URL PostgreSQL usada pela aplicação. |
| `DIRECT_URL` | Condicional | Conexão direta para Prisma quando a URL principal usar pooler. |
| `JWT_SECRET` | Sim | Segredo forte, aleatório e exclusivo por ambiente. |
| `FRONTEND_URL` | Sim | Origem pública usada nos links de recuperação de senha. |
| `CORS_ORIGIN` | Sim | Origens permitidas, separadas por vírgula e sem caminhos. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | Para e-mail | Configuração do serviço SMTP. |
| `NODE_ENV` | Recomendado | Definir como `production`. |
| `PORT` | Não cadastrar manualmente | O Railway injeta a porta; o servidor já lê essa variável. |

A `CORS_ORIGIN` deve conter somente a origem efetiva do frontend, por exemplo `https://app.seudominio.com`, sem caminho ou barra final. Durante validação, adicionar apenas domínios de preview que realmente precisem acessar a API.

## Frontend na Vercel

- Root Directory: `frontend`.
- Install: `npm ci`.
- Build: `npm run build`.
- Output: `dist`.
- Build Environment Variable: `VITE_API_URL=https://<dominio-publico-do-backend>/api`.

Após gerar o domínio público do backend no Railway, atualizar `VITE_API_URL`, `FRONTEND_URL` e `CORS_ORIGIN` com os domínios definitivos. Variáveis `VITE_*` são incorporadas ao bundle do navegador e nunca devem conter segredos.

## Health checks e validação

- Endpoint de liveness existente: `GET /api/health`.
- Endpoint de diagnóstico do banco: `GET /api/database`; executa uma consulta PostgreSQL, mas não deve ser exposto como health check público sem revisão de segurança.
- O health check Railway deve usar `/api/health` para confirmar que a aplicação iniciou. Esse endpoint não valida disponibilidade do banco; a conectividade deve ser validada separadamente antes da liberação do tráfego de produção.

Após o primeiro deploy, validar:
1. Logs de inicialização sem erros e resposta HTTP 200 em `/api/health`.
2. Conectividade PostgreSQL e execução das migrations.
3. CORS a partir do domínio real do frontend.
4. Login, autenticação, recuperação de senha e operações financeiras em ambiente controlado.
5. Política de backup e restauração do PostgreSQL.

## Ordem de implantação

1. Criar o projeto e o ambiente Railway.
2. Provisionar PostgreSQL, configurar backups e obter a conexão privada.
3. Criar o serviço backend apontando para `main`, Root Directory `/backend`, com os comandos e health check acima.
4. Cadastrar secrets e variáveis de ambiente.
5. Fazer o primeiro deploy com uma réplica e validar migrations, logs e health check.
6. Gerar domínio público para a API.
7. Configurar `VITE_API_URL` na Vercel e ajustar `FRONTEND_URL` e `CORS_ORIGIN` no Railway.
8. Publicar frontend e executar smoke tests ponta a ponta.
9. Só depois da validação, decidir a automação de CD e os controles de deploy/rollback.

## Continuous Deployment (GitHub Actions → Railway)

O workflow `.github/workflows/cd-railway.yml` implementa o deploy do backend após a CI:

1. Aguarda o workflow `Silver Bank CI` terminar para um push na branch `main`.
2. Só continua se a CI tiver conclusão `success` e a variável `RAILWAY_CD_ENABLED` estiver definida como `true`.
3. Faz checkout do SHA exato que foi validado pela CI, evitando deployar um commit diferente.
4. Envia somente o diretório `backend/` ao serviço Railway selecionado.
5. Aguarda resposta HTTP de sucesso em `/api/health`; se a API não ficar saudável em até 10 minutos, o job falha.
6. Usa concorrência serializada para impedir que dois deploys de produção sejam executados simultaneamente.

O workflow não executa em Pull Requests. Até que as configurações e credenciais sejam cadastradas, ele permanece desabilitado pelo gate `RAILWAY_CD_ENABLED`.

### Configuração necessária no GitHub

Criar o Environment `production` em Settings → Environments. Recomenda-se configurar proteção/aprovação do ambiente antes de habilitar deploy de produção.

Criar a variável de repositório `RAILWAY_CD_ENABLED` em Settings → Secrets and variables → Actions → Variables. Manter ausente ou `false` até a infraestrutura estar pronta; definir `true` apenas para habilitar o CD.

No Environment `production`, cadastrar:

**Secret**
- `RAILWAY_TOKEN`: Project Token do Railway, criado para o projeto e ambiente de produção. Não usar token pessoal/account-wide.

**Variables**
- `RAILWAY_PROJECT_ID`: ID do projeto Railway.
- `RAILWAY_ENVIRONMENT`: nome do ambiente Railway, normalmente `production`.
- `RAILWAY_SERVICE_ID`: ID do serviço de backend.
- `RAILWAY_PUBLIC_URL`: URL pública HTTPS da API, sem o sufixo `/api`, usada pelo smoke test.

O serviço deve ter Root Directory `/backend`, e o projeto/ambiente/serviço precisam corresponder ao token e às variáveis cadastradas. O comando do workflow usa a Railway CLI em modo CI.

**Fonte única de deploy:** se o serviço também estiver conectado ao GitHub com autodeploy nativo habilitado, desabilitar esse autodeploy para evitar dois deploys concorrentes. O GitHub Actions será o único mecanismo de deploy do backend.

O token de projeto é restrito ao ambiente e é o mecanismo recomendado pela Railway para automação via CLI. O workflow não cria projeto, serviço, banco, domínio ou secrets no Railway.

### Migrations

Por enquanto, o script `npm start` continua executando `npm run migrate:deploy` antes de iniciar a API. O workflow serializa os deploys e a configuração inicial deve usar apenas uma réplica. Não configurar simultaneamente um Pre-deploy Command de migrations no Railway: isso duplicaria a execução.

Antes de aumentar réplicas ou adotar deploys concorrentes, separar migrations do start e configurar um único Pre-deploy Command no Railway, garantindo que o Prisma CLI esteja presente na imagem de execução.

### Escopo atual

Este workflow automatiza o **backend no Railway**. O frontend permanece hospedado na Vercel; o deploy do frontend deve continuar pela integração Git da Vercel já configurada ou ser automatizado separadamente após confirmar o projeto e os tokens disponíveis. Nenhum deploy é iniciado enquanto o gate e as credenciais não estiverem configurados.

## Segurança e decisões ainda necessárias

- Não armazenar secrets, tokens, senhas ou URLs com credenciais no Git.
- Manter `RAILWAY_CD_ENABLED` desabilitado até configurar ambiente, domínio, variáveis, backups, rollback e proteção do Environment `production`.
- Manter CI obrigatória em Pull Requests para `main`; deploy não deve executar em PRs.
- Separar migrations do start antes de escalar o backend.
- Definir alertas de custo/uso do Railway e monitoramento de erros.
- Confirmar que o autodeploy nativo do Railway está desabilitado quando o GitHub Actions for o único mecanismo de deploy.
- Testar restauração de backup e documentar RPO/RTO.
- Configurar domínio final e origens CORS exatas.

Nenhum serviço Railway ou Vercel foi criado ou alterado por esta preparação. Nenhum deploy de produção foi iniciado.

## Referências oficiais

- [Railway: Deploying a Monorepo](https://docs.railway.com/deployments/monorepo)
- [Railway: Build Configuration](https://docs.railway.com/builds/build-configuration)
- [Railway: Healthchecks](https://docs.railway.com/deployments/healthchecks)
- [Railway: Infrastructure as Code](https://docs.railway.com/infrastructure-as-code)
- [Railway: Config as Code (deprecation notice)](https://docs.railway.com/config-as-code)
