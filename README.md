# SilverBank

<p align="center">
  <strong>Uma experiência bancária digital Full Stack, construída com React, TypeScript e Node.js.</strong>
</p>

<p align="center">
  <a href="https://github.com/edusilverfit/-Silver-Bank/actions/workflows/ci.yml"><img src="https://github.com/edusilverfit/-Silver-Bank/actions/workflows/ci.yml/badge.svg?branch=main" alt="Silver Bank CI"></a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" alt="Express 5">
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white" alt="Prisma 7">
  <img src="https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel" alt="Vercel">
  <img src="https://img.shields.io/badge/API-Railway-0B0D0E?logo=railway" alt="Railway">
</p>

O **SilverBank** é uma plataforma bancária fictícia desenvolvida como projeto **Full Stack** para demonstrar construção de interfaces, APIs REST, persistência de dados, autenticação, segurança e integridade de operações financeiras.

A aplicação combina identidade visual em preto e dourado, landing page pública, dashboard financeiro e funcionalidades de movimentação entre contas.

> [!WARNING]
> **Projeto demonstrativo e educacional.** Não é uma instituição financeira real. Saldos, contas, cartões, transferências e demais operações são simulados. Não utilize dados pessoais, credenciais reais ou informações financeiras sensíveis.

## Demonstração

<p align="center">
  <a href="https://frontend-howlsakh9-eduardo-akere.vercel.app/">
    <strong>🌐 Abrir SilverBank — ambiente de produção</strong>
  </a>
  <br>
  <sub>Deploy Vercel validado como READY na branch main.</sub>
</p>

Assista à apresentação do projeto, com narração e demonstração da interface:

[**▶ Assistir à apresentação completa do SilverBank**](docs/SilverBank_Apresentacao_Completa_Com_Narracao.mp4)

O vídeo está versionado em `docs/` e demonstra os principais fluxos da interface.

## Interface

A interface publicada pode ser acessada pelo link de demonstração acima. A apresentação em vídeo também documenta a landing page e os fluxos principais do produto.

> **Capturas de tela:** as imagens estáticas da landing page e do dashboard ainda não foram adicionadas ao repositório. Para manter esta documentação fiel ao produto, não foram utilizadas imagens ilustrativas ou mockups como se fossem capturas reais.

## Funcionalidades

### Experiência e interface
- Landing page pública para apresentar a plataforma.
- Identidade visual consistente em preto, dourado e tons neutros.
- Dashboard com visão geral financeira e indicadores.
- Painéis organizados para perfil, operações, Pix e informações da conta.
- Layout responsivo e componentes reutilizáveis.

### Conta e operações
- Cadastro e autenticação de usuários.
- Consulta de saldo e dados da conta.
- Depósitos e saques simulados.
- Transferências entre contas.
- Transferências via Pix e gerenciamento de chaves Pix.
- Histórico e consulta de movimentações.
- Exportação de extrato em PDF.

### Cartões e relacionamento
- Cartões virtuais demonstrativos.
- Modalidades débito, crédito e pré-pago.
- Categorias Classic, Gold, Platinum, Black e Diamond.
- Bloqueio e desbloqueio de cartão.
- Notificações e gerenciamento de perfil.

### Segurança e integridade
- Autenticação baseada em JWT.
- Hash de senhas com bcrypt.
- Fluxo de recuperação e alteração de senha.
- Registro de atividades de segurança.
- Cabeçalhos HTTP de segurança e limitação de requisições.
- Verificação de disponibilidade do banco de dados.
- **Idempotência em operações financeiras**, utilizando a chave `Idempotency-Key` para evitar a duplicação de operações em reenvios de requisições.

## Stack tecnológica

| Camada | Tecnologias |
| --- | --- |
| Front-end | React 19, TypeScript, Vite 8, Recharts |
| Back-end | Node.js, TypeScript, Express 5 |
| Persistência | PostgreSQL, Prisma ORM 7, driver `pg` |
| Autenticação e segurança | JWT, bcryptjs, express-rate-limit |
| E-mail e documentos | Nodemailer, PDFKit |
| Testes | Vitest, Testing Library, Jest, Supertest |
| Infraestrutura | Vercel, Railway e Neon |

## Arquitetura Full Stack

O front-end React consome a API REST Express. A API concentra autenticação, validações e regras de negócio, enquanto o Prisma gerencia o acesso ao PostgreSQL hospedado no Neon.

```mermaid
flowchart TB
    U["Pessoa usuária"] --> B["Navegador"]
    B --> FE["Frontend · React 19 + TypeScript + Vite"]
    FE -->|HTTPS · REST · JSON| API["Backend · Node.js + Express 5"]
    API --> AUTH["Autenticação · JWT"]
    API --> SVC["Controllers · Services · Middlewares"]
    SVC --> ORM["Prisma ORM 7"]
    ORM --> DB[("PostgreSQL · Neon")]
    SVC --> MAIL["SMTP · Nodemailer"]
    FE -. "Deploy contínuo" .-> V["Vercel"]
    API -. "Deploy contínuo" .-> R["Railway"]
    CI["GitHub Actions · CI"] -. "Build, testes e cobertura" .-> FE
    CI -.-> API
```

### Estrutura do repositório

```text
-Silver-Bank/
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── cd-railway.yml
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── scripts/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── test/
│   ├── vitest.config.ts
│   └── package.json
├── docs/
│   ├── SilverBank_Apresentacao_Completa_Com_Narracao.mp4
│   └── deployment.md
└── README.md
```

## Qualidade, testes e cobertura

A integração contínua está configurada em GitHub Actions. O workflow valida o back-end com PostgreSQL, executa testes de integração e inicialização, verifica TypeScript, executa a suíte com cobertura, roda os testes do front-end e gera o build de produção.

### Última execução validada

| Verificação | Resultado |
| --- | --- |
| GitHub Actions — Silver Bank CI | **PASS** |
| Backend tests and coverage | **PASS** |
| PostgreSQL integration tests | **PASS** |
| TypeScript check | **PASS** |
| Startup migration diagnostics | **PASS** |
| Frontend tests | **PASS** |
| Frontend production build | **PASS** |

**Execução:** [GitHub Actions #249](https://github.com/edusilverfit/-Silver-Bank/actions/runs/50202184905) · **Commit:** `cfee5b9` · **Branch:** `main`.

### Cobertura medida pelo CI

Os indicadores abaixo foram calculados a partir dos relatórios de cobertura gerados e armazenados como artefatos dessa execução do workflow.

| Métrica | Front-end | Back-end |
| --- | ---: | ---: |
| Lines | **88,07%** | **84,20%** |
| Functions | **84,57%** | **84,55%** |
| Branches | **79,11%** | **76,66%** |
| Statements | Relatório LCOV não expõe total separado | **81,09%** |

Relatórios completos disponíveis nos artefatos da [execução #249](https://github.com/edusilverfit/-Silver-Bank/actions/runs/50202184905). Os percentuais são resultados daquela execução e podem mudar conforme o código evolui.

## Configuração local

### Pré-requisitos

- Node.js 22 ou superior.
- npm.
- PostgreSQL (ou uma instância compatível, como Neon).
- Git.

### 1. Clone o repositório

```bash
git clone https://github.com/edusilverfit/-Silver-Bank.git
cd -Silver-Bank
```

### 2. Configure o back-end

```bash
cd backend
npm install
cp .env.example .env
```

Preencha as variáveis no arquivo `.env`:

| Variável | Finalidade |
| --- | --- |
| `PORT` | Porta HTTP da API (padrão: `3001`) |
| `CORS_ORIGIN` | Origem ou origens permitidas pelo CORS |
| `FRONTEND_URL` | URL do front-end usada pela aplicação |
| `DATABASE_URL` | String de conexão do PostgreSQL |
| `DIRECT_URL` | Conexão direta opcional para operações do Prisma |
| `JWT_SECRET` | Segredo usado para assinar tokens JWT |
| `SMTP_HOST` | Servidor SMTP |
| `SMTP_PORT` | Porta SMTP |
| `SMTP_SECURE` | Indica se a conexão SMTP utiliza TLS |
| `SMTP_USER` | Usuário SMTP |
| `SMTP_PASSWORD` | Senha ou credencial SMTP |

Gere o Prisma Client e aplique as migrations:

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
```

Inicie a API:

```bash
npm run dev
```

Por padrão, a API inicia na porta `3001`.

### 3. Configure o front-end

Em outro terminal, na raiz do repositório:

```bash
cd frontend
npm install
```

A URL da API pode ser configurada pela variável `VITE_API_URL`. Em desenvolvimento, o front-end utiliza `http://localhost:3001/api` como padrão.

Inicie o Vite:

```bash
npm run dev
```

A interface ficará disponível, por padrão, em `http://localhost:5173`.

## Scripts disponíveis

### Front-end

Execute dentro de `frontend/`:

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Verifica TypeScript e gera o build de produção |
| `npm run lint` | Executa o Oxlint |
| `npm run preview` | Serve localmente o build gerado |

Os testes de front-end são executados pelo Vitest no workflow de CI.

### Back-end

Execute dentro de `backend/`:

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia a API com reinicialização automática |
| `npm run build` | Gera o Prisma Client e compila o TypeScript |
| `npm start` | Inicia a aplicação |
| `npm test` | Executa os testes Jest |
| `npm run test:coverage` | Executa os testes com relatório de cobertura |
| `npm run test:integration` | Executa os testes de integração |
| `npm run test:startup` | Executa os testes de inicialização |
| `npm run migrate:deploy` | Aplica migrations pendentes |

## Deploy e infraestrutura

A arquitetura de publicação utiliza serviços separados:

- **Front-end:** Vercel.
- **API:** Railway.
- **Banco de dados:** PostgreSQL gerenciado no Neon.
- **CI:** GitHub Actions.

O workflow de CD do Railway está condicionado à conclusão bem-sucedida da CI e à configuração explícita do gate `RAILWAY_CD_ENABLED`. Consulte [docs/deployment.md](docs/deployment.md) para as instruções de configuração e operação.

Nunca versione arquivos `.env`, tokens, senhas ou credenciais. Variáveis `VITE_*` são incorporadas ao bundle do navegador e não devem conter segredos.

## Decisões técnicas em destaque

- Separação entre interface, API, regras de negócio e persistência.
- Prisma ORM para modelagem relacional e migrations.
- JWT para autenticação e bcrypt para hash de senhas.
- Idempotência nas operações de depósito, saque, transferência e Pix.
- Testes automatizados e integração contínua com banco PostgreSQL.
- Deploys separados para front-end e back-end.

## Objetivos de aprendizado

- Desenvolver uma aplicação Full Stack com TypeScript.
- Projetar e consumir APIs REST.
- Modelar dados relacionais e gerenciar migrations.
- Implementar autenticação e práticas de segurança.
- Tratar consistência e idempotência em operações financeiras.
- Estruturar componentes reutilizáveis e manter código organizado.
- Criar testes automatizados para regras e fluxos da aplicação.
- Preparar aplicações para publicação em ambientes de nuvem.

## Autor

Desenvolvido por **Eduardo Silveira** como projeto de estudo, portfólio e evolução profissional em desenvolvimento Full Stack.

- GitHub: [@edusilverfit](https://github.com/edusilverfit)
- Repositório: [edusilverfit/-Silver-Bank](https://github.com/edusilverfit/-Silver-Bank)
