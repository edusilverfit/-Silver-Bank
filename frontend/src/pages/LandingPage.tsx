interface LandingPageProps {
  onLogin: () => void;
  onRegister: () => void;
}

const cardTiers = [
  {
    name: "Silver Classic",
    label: "Para começar",
    description: "O essencial para organizar sua vida financeira com praticidade e segurança.",
    balance: "Sem saldo mínimo",
    relationship: "Desde a abertura da conta",
    accent: "classic",
    featured: false,
  },
  {
    name: "Silver Gold",
    label: "Mais possibilidades",
    description: "Mais benefícios para quem já construiu uma relação com o SilverBank.",
    balance: "Média de R$ 5 mil",
    relationship: "A partir de 3 meses",
    accent: "gold",
    featured: false,
  },
  {
    name: "Silver Platinum",
    label: "Experiência premium",
    description: "Uma experiência diferenciada para clientes com maior movimentação.",
    balance: "Média de R$ 20 mil",
    relationship: "A partir de 6 meses",
    accent: "platinum",
    featured: true,
  },
  {
    name: "Silver Black",
    label: "Exclusividade",
    description: "Um nível superior de experiência para relacionamentos financeiros sólidos.",
    balance: "Média de R$ 50 mil",
    relationship: "A partir de 12 meses",
    accent: "black",
    featured: false,
  },
  {
    name: "Silver Diamond",
    label: "Nosso nível máximo",
    description: "O reconhecimento de uma longa jornada e de um relacionamento consistente.",
    balance: "Média de R$ 100 mil",
    relationship: "A partir de 24 meses",
    accent: "diamond",
    featured: false,
  },
] as const;

function LandingPage({ onLogin, onRegister }: LandingPageProps) {
  return (
    <main className="public-site">
      <header className="public-header">
        <a className="public-brand" href="#inicio" aria-label="SilverBank, início">
          <span className="public-brand-mark" aria-hidden="true">S</span>
          <span className="public-brand-name">SILVER BANK</span>
        </a>

        <nav className="public-navigation" aria-label="Navegação principal">
          <a href="#beneficios">Por que SilverBank</a>
          <a href="#cartoes">Cartões</a>
          <a href="#seguranca">Segurança</a>
        </nav>

        <div className="public-header-actions">
          <button className="public-login-button" type="button" onClick={onLogin}>
            Acessar conta
          </button>
          <button className="public-open-button" type="button" onClick={onRegister}>
            Abra sua conta
          </button>
        </div>
      </header>

      <section className="public-hero" id="inicio">
        <div className="public-hero-copy">
          <span className="public-eyebrow">SUA VIDA. SEU BANCO. SEU RITMO.</span>
          <h1>O próximo passo da sua vida financeira <em>começa aqui.</em></h1>
          <p>
            Uma experiência bancária digital, simples e segura. Resolva sua vida
            financeira em um só lugar, com liberdade para fazer acontecer.
          </p>
          <div className="public-hero-actions">
            <button className="public-cta" type="button" onClick={onRegister}>
              Quero abrir minha conta <span aria-hidden="true">→</span>
            </button>
            <a className="public-text-link" href="#cartoes">Conheça nossos cartões</a>
          </div>
          <div className="public-trust-note">
            <span className="public-trust-icon" aria-hidden="true">✓</span>
            Conta digital com Pix, transferências e gestão em um só lugar.
          </div>
        </div>

        <div className="public-hero-art" aria-label="Cartões SilverBank em destaque">
          <div className="public-orbit public-orbit-one" />
          <div className="public-orbit public-orbit-two" />
          <div className="public-hero-card public-hero-card-back">
            <div className="public-card-top"><span>SILVERBANK</span><span>◉</span></div>
            <div className="public-card-chip" />
            <div className="public-card-number">•••• &nbsp; •••• &nbsp; •••• &nbsp; 4829</div>
            <div className="public-card-bottom"><span>CLIENTE SILVER</span><strong>VISA</strong></div>
          </div>
          <div className="public-hero-card public-hero-card-front">
            <div className="public-card-top"><span>SILVERBANK</span><span className="public-card-contactless">)))</span></div>
            <div className="public-card-chip" />
            <div className="public-card-number">•••• &nbsp; •••• &nbsp; •••• &nbsp; 2026</div>
            <div className="public-card-bottom"><span>SEU NOME AQUI</span><strong>VISA</strong></div>
          </div>
          <div className="public-floating-note">
            <span>✦</span>
            <div><strong>Feito para você</strong><small>Uma experiência mais simples</small></div>
          </div>
        </div>
      </section>

      <section className="public-benefits" id="beneficios">
        <div className="public-section-intro">
          <span className="public-eyebrow">MENOS COMPLICAÇÃO, MAIS CONTROLE</span>
          <h2>Seu dinheiro acompanha <em>seus planos.</em></h2>
          <p>As ferramentas que você precisa, com uma experiência pensada para facilitar o seu dia.</p>
        </div>
        <div className="public-benefit-grid">
          <article className="public-benefit">
            <span className="public-benefit-icon">↗</span>
            <h3>Pix e transferências</h3>
            <p>Movimente seu dinheiro com praticidade e acompanhe suas operações.</p>
          </article>
          <article className="public-benefit">
            <span className="public-benefit-icon">◷</span>
            <h3>Tudo sob controle</h3>
            <p>Consulte saldo, acompanhe seu extrato e visualize seu resumo financeiro.</p>
          </article>
          <article className="public-benefit">
            <span className="public-benefit-icon">◇</span>
            <h3>Segurança em primeiro lugar</h3>
            <p>Gerencie seus acessos e acompanhe atividades importantes da sua conta.</p>
          </article>
        </div>
      </section>

      <section className="public-cards-section" id="cartoes">
        <div className="public-section-intro public-section-intro-centered">
          <span className="public-eyebrow">UM CARTÃO PARA CADA ETAPA</span>
          <h2>Sua jornada merece <em>evoluir.</em></h2>
          <p>
            Conheça as cinco categorias de cartão SilverBank. Sua categoria evolui
            conforme o relacionamento com o banco, o saldo médio e a movimentação da conta.
          </p>
        </div>
        <div className="public-tier-grid">
          {cardTiers.map((tier) => (
            <article
              className={`public-tier-card public-tier-${tier.accent}${tier.featured ? " public-tier-featured" : ""}`}
              key={tier.name}
            >
              <div className="public-tier-card-visual">
                <div className="public-tier-card-brand">SILVERBANK <span>◉</span></div>
                <div className="public-tier-chip" />
                <div className="public-tier-card-number">•••• &nbsp; •••• &nbsp; •••• &nbsp; 4829</div>
                <div className="public-tier-card-footer"><span>SEU NOME</span><strong>VISA</strong></div>
              </div>
              <div className="public-tier-content">
                <span className="public-tier-label">{tier.label}</span>
                <h3>{tier.name}</h3>
                <p>{tier.description}</p>
                <div className="public-tier-requirements">
                  <span><small>Saldo médio indicativo</small><strong>{tier.balance}</strong></span>
                  <span><small>Relacionamento</small><strong>{tier.relationship}</strong></span>
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="public-tier-disclaimer">
          As categorias são atribuídas automaticamente conforme os critérios de elegibilidade
          do SilverBank. É necessário ter pelo menos 3 transações concluídas. Os valores e
          prazos apresentados são critérios indicativos de evolução, não uma solicitação
          de cartão ou promessa de concessão.
        </p>
        <div className="public-cards-cta">
          <div><strong>Pronto para começar sua jornada?</strong><span>Abra sua conta e acompanhe sua evolução.</span></div>
          <button className="public-cta" type="button" onClick={onRegister}>Abra sua conta <span aria-hidden="true">→</span></button>
        </div>
      </section>

      <section className="public-security" id="seguranca">
        <div className="public-security-symbol" aria-hidden="true">S</div>
        <div>
          <span className="public-eyebrow">CONFIANÇA EM CADA MOVIMENTO</span>
          <h2>Você no controle. <em>Sempre.</em></h2>
          <p>
            Acompanhe suas movimentações, gerencie seu perfil e tenha recursos de
            segurança acessíveis diretamente na sua conta.
          </p>
        </div>
        <button className="public-security-link" type="button" onClick={onRegister}>Conheça o SilverBank →</button>
      </section>

      <footer className="public-footer">
        <a className="public-brand" href="#inicio">
          <span className="public-brand-mark" aria-hidden="true">S</span>
          <span className="public-brand-name">SILVER BANK</span>
        </a>
        <span>© 2026 SilverBank. Uma experiência bancária digital.</span>
        <button type="button" onClick={onLogin}>Acessar minha conta</button>
      </footer>
    </main>
  );
}

export default LandingPage;
