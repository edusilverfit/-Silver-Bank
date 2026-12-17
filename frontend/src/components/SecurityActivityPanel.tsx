import type { SecurityActivity } from "../types/dashboard";

interface SecurityActivityPanelProps {
  activities: SecurityActivity[];
  loading: boolean;
  error: string;
}

export default function SecurityActivityPanel({
  activities,
  loading,
  error,
}: SecurityActivityPanelProps) {
  return (
    <section className="security-section" id="security">
      <div className="section-header">
        <h2>Central de Segurança</h2>
        <p>Acompanhe as atividades e os eventos de segurança da sua conta.</p>
      </div>
      <div className="security-card">
        <div className="security-card-header">
          <div>
            <h3>Histórico de atividades</h3>
            <p>Confira os últimos eventos relacionados à proteção da sua conta.</p>
          </div>
          <span className="security-status">Conta monitorada</span>
        </div>
        {loading && <p className="security-feedback">Carregando atividades de segurança...</p>}
        {error && <p className="operation-error" role="alert">{error}</p>}
        {!loading && !error && activities.length === 0 && (
          <div className="security-empty">
            <h3>Nenhuma atividade registrada</h3>
            <p>As atividades de segurança da sua conta aparecerão aqui.</p>
          </div>
        )}
        {!loading && activities.length > 0 && (
          <div className="security-activity-list">
            {activities.map((activity) => (
              <article className="security-activity-item" key={activity.id}>
                <div className="security-activity-icon">
                  {activity.type === "LOGIN" ? "✓" : activity.type === "FAILED_LOGIN" ? "!" : activity.type === "PASSWORD_CHANGED" || activity.type === "PASSWORD_RESET_COMPLETED" ? "🔒" : "•"}
                </div>
                <div className="security-activity-info">
                  <h4>{activity.type.replaceAll("_", " ")}</h4>
                  <p>{activity.description}</p>
                  <span>{new Date(activity.createdAt).toLocaleString("pt-BR")}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
