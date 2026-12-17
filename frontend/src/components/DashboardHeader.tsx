import type { Notification, User } from "../types/dashboard";

interface DashboardHeaderProps {
  user: User | null;
  notifications: Notification[];
  unreadCount: number;
  notificationOpen: boolean;
  notificationLoading: boolean;
  notificationError: string;
  onToggleNotifications: () => void;
  onReadNotification: (notification: Notification) => Promise<void>;
  onReadAllNotifications: () => Promise<void>;
}

export default function DashboardHeader({
  user,
  notifications,
  unreadCount,
  notificationOpen,
  notificationLoading,
  notificationError,
  onToggleNotifications,
  onReadNotification,
  onReadAllNotifications,
}: DashboardHeaderProps) {
  return (
    <header className="dashboard-header">
      <div>
        <h1>SILVER BANK</h1>
        <p>Bem-vindo ao seu banco digital.</p>
      </div>

      <div className="dashboard-header-actions">
        <span>{user?.name || "Usuário"}</span>
        <div className="notification-container">
          <button
            type="button"
            className="notification-button"
            aria-label={`Notificações${unreadCount ? `, ${unreadCount} não lidas` : ""}`}
            aria-expanded={notificationOpen}
            aria-controls="notification-panel"
            onClick={onToggleNotifications}
          >
            <span aria-hidden="true">♢</span>
            {unreadCount > 0 && (
              <span className="notification-count">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {notificationOpen && (
            <section
              className="notification-panel"
              id="notification-panel"
              aria-label="Notificações"
            >
              <div className="notification-panel-header">
                <h2>Notificações</h2>
                <button
                  type="button"
                  onClick={() => void onReadAllNotifications()}
                  disabled={notificationLoading || unreadCount === 0}
                >
                  Marcar todas como lidas
                </button>
              </div>

              {notificationError && (
                <p className="notification-error" role="alert">
                  {notificationError}
                </p>
              )}

              {notificationLoading ? (
                <p className="notification-empty">Carregando...</p>
              ) : notifications.length === 0 ? (
                <p className="notification-empty">
                  Você não tem notificações.
                </p>
              ) : (
                <ul className="notification-list">
                  {notifications.map((notification) => (
                    <li key={notification.id}>
                      <button
                        type="button"
                        className={`notification-item${notification.readAt ? "" : " is-unread"}`}
                        onClick={() => void onReadNotification(notification)}
                        disabled={notificationLoading}
                      >
                        <span className="notification-item-title">
                          {notification.title}
                        </span>
                        <span>{notification.message}</span>
                        <time dateTime={notification.createdAt}>
                          {new Date(notification.createdAt).toLocaleString("pt-BR")}
                        </time>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </header>
  );
}
