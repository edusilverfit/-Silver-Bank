# SilverBank

Plataforma bancária digital fictícia desenvolvida como projeto **Full Stack** para demonstrar construção de interfaces, APIs REST, persistência de dados, autenticação, segurança e integridade de operações financeiras.

O SilverBank reúne uma experiência bancária com identidade visual em preto e dourado, página inicial pública, dashboard financeiro e funcionalidades de movimentação entre contas.

> [!WARNING]
> **Projeto demonstrativo e educacional.** Não é uma instituição financeira real. Saldos, contas, cartões, transferências e demais operações são simulados; não utilize dados pessoais, credenciais reais ou informações financeiras sensíveis.

## Demonstração

Assista à apresentação do projeto, com narração e demonstração da interface:

[**▶ Assistir à apresentação completa do SilverBank**](docs/SilverBank_Apresentacao_Com_Narracao.mp4)

O vídeo também está disponível diretamente no repositório em `docs/`.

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

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Front-end | React 19, TypeScript, Vite 8, Recharts |
| Back-end | Node.js, TypeScript, Express 5 |
| Persistência | PostgreSQL, Prisma ORM 7, driver `pg` |
| Autenticação e segurança | JWT, bcryptjs, express-rate-limit |
| E-mail e documentos | Nodemailer, PDFKit |
| Qualidade | Vitest, Testing Library, Jest, Supertest |
| Infraestrutura | Vercel (front-end), Railway (API e serviços de back-end) |

## Arquitetura do repositório

```text
-Silver-Bank/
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
│   ├── .env.example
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
│   └── SilverBank_Apresentacao_Com_Narracao.mp4
└── README.md
```

O front-end consome a API REST do back-end. O back-end concentra regras de negócio, autenticação, validações e acesso ao PostgreSQL por meio do Prisma.

## Pré-requisitos

- Node.js compatível com as versões utilizadas pelo projeto.
- npm.
- PostgreSQL.
- Git.

## Configuração local

### 1. Clone o repositório

```bash
git clone https://github.com/edusilverfit/-Silver-Bank.git
cd -Silver-Bank
```

### 2. Configure o back-end

```bash
cd backend
npm install
```

Crie o arquivo `.env` a partir do modelo:

```bash
cp .env.example .env
```

Preencha as variáveis:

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

Inicie a API em desenvolvimento:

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

A URL da API pode ser configurada pela variável `VITE_API_URL`. Em desenvolvimento, o front-end utiliza `http://localhost:3001/api` como padrão; em produção, utiliza a URL de produção configurada no código.

Para iniciar o Vite:

```bash
npm run dev
```

A interface ficará disponível, por padrão, em `http://localhost:5173`.

## Scripts disponíveis

### Front-end

Execute os comandos dentro de `frontend/`:

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Verifica os tipos TypeScript e gera o build de produção |
| `npm run lint` | Executa o Oxlint |
| `npm run preview` | Serve localmente o build gerado |

A configuração de testes utiliza Vitest, ambiente jsdom e Testing Library.

### Back-end

Execute os comandos dentro de `backend/`:

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia a API com reinicialização automática |
| `npm run build` | Gera o Prisma Client e compila o TypeScript |
| `npm start` | Inicia a aplicação |
| `npm test` | Executa os testes Jest |
| `npm run test:coverage` | Executa os testes com relatório de cobertura |
| `npm run test:integration` | Executa o teste de integração de contas |
| `npm run test:startup` | Executa os testes de inicialização |
| `npm run migrate:deploy` | Aplica migrations pendentes |

## Deploy

A arquitetura de publicação utiliza serviços separados:

- **Front-end:** hospedado na Vercel.
- **Back-end:** hospedado no Railway.
- **Banco de dados:** PostgreSQL.

Configure as variáveis de ambiente correspondentes em cada plataforma. No front-end, defina `VITE_API_URL` com a URL pública da API; no back-end, configure banco, CORS, autenticação e SMTP. Nunca versione arquivos `.env`, tokens, senhas ou credenciais.

## Qualidade e decisões técnicas

O desenvolvimento inclui testes automatizados no front-end e no back-end, além de refatorações voltadas à separação de responsabilidades e à manutenção do código.

Um cuidado importante está na idempotência das operações financeiras: requisições de depósito, saque, transferência e Pix utilizam uma chave de idempotência, permitindo reconhecer reenvios e impedir que uma mesma solicitação seja processada mais de uma vez.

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
