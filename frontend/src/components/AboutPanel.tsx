export default function AboutPanel() {
  return (
    <section className="about-section">
      <div className="section-heading">
        <h2>Nossa história</h2>
        <p>Conheça a proposta por trás do SilverBank.</p>
      </div>

      <article className="about-card">
        <h3>Uma experiência bancária digital, construída com tecnologia</h3>
        <p>
          O SilverBank surgiu como um projeto de banco digital com o objetivo de
          reunir, em uma única experiência, os serviços essenciais para a gestão
          financeira do dia a dia. Sua evolução começou pela estrutura central de
          uma conta digital e foi ampliada gradualmente para incluir movimentações,
          transferências, pagamentos via Pix e cartões virtuais.
        </p>
        <p>
          Ao longo do desenvolvimento, o projeto também passou a priorizar
          confiabilidade e proteção: autenticação, recuperação e alteração de senha,
          histórico de atividades de segurança, notificações, validação das
          operações financeiras e mecanismos de idempotência para reduzir o risco
          de processamento duplicado.
        </p>
        <p>
          Hoje, o SilverBank reúne uma interface web, uma API própria e uma
          infraestrutura de produção com banco de dados PostgreSQL. A proposta
          continua sendo evoluir de forma consistente, com foco em clareza,
          segurança e uma experiência simples para quem utiliza os serviços.
        </p>
        <span className="about-note">
          SilverBank — um projeto em evolução, desenvolvido com foco em tecnologia
          financeira.
        </span>
      </article>
    </section>
  );
}
