import type { DashboardPage, User } from "../types/dashboard";

interface DashboardSidebarProps {
  activePage: DashboardPage;
  user: User | null;
  onPageChange: (page: DashboardPage) => void;
  onLogout: () => void;
}

const navigationItems: { page: DashboardPage; label: string }[] = [
  { page: "overview", label: "Visão Geral" },
  { page: "operations", label: "Operações" },
  { page: "transfers", label: "Transferências" },
  { page: "pix", label: "Pix e Chaves" },
  { page: "statement", label: "Extrato" },
  { page: "profile", label: "Meu Perfil" },
  { page: "security", label: "Segurança" },
  { page: "about", label: "Sobre o SilverBank" },
];

export default function DashboardSidebar({
  activePage,
  user,
  onPageChange,
  onLogout,
}: DashboardSidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">S</div>
        <h2>SILVER BANK</h2>
      </div>

      <nav className="sidebar-nav" aria-label="Navegação principal">
        {navigationItems.map(({ page, label }) => (
          <button
            key={page}
            type="button"
            className={activePage === page ? "active" : ""}
            aria-current={activePage === page ? "page" : undefined}
            onClick={() => onPageChange(page)}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <span>{user?.name || "Usuário"}</span>
        <p>Silver Bank © 2026</p>
        <button
          type="button"
          className="logout-button"
          onClick={onLogout}
        >
          Sair da conta
        </button>
      </div>
    </aside>
  );
}
