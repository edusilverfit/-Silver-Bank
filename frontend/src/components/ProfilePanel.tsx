interface ProfilePanelProps {
  profileName: string;
  profileEmail: string;
  profileLoading: boolean;
  profileMessage: string;
  profileError: string;
  onProfileNameChange: (value: string) => void;
  onProfileEmailChange: (value: string) => void;
  onUpdateProfile: () => void | Promise<void>;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  passwordLoading: boolean;
  passwordMessage: string;
  passwordError: string;
  onCurrentPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onChangePassword: () => void | Promise<void>;
}

export default function ProfilePanel({
  profileName,
  profileEmail,
  profileLoading,
  profileMessage,
  profileError,
  onProfileNameChange,
  onProfileEmailChange,
  onUpdateProfile,
  currentPassword,
  newPassword,
  confirmPassword,
  passwordLoading,
  passwordMessage,
  passwordError,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onChangePassword,
}: ProfilePanelProps) {
  return (
    <section className="profile-section" id="profile">
      <div className="section-header">
        <h2>Meu Perfil</h2>
        <p>Gerencie suas informações pessoais.</p>
      </div>

      <div className="profile-card">
        <div className="profile-field">
          <label htmlFor="profile-name">Nome completo</label>
          <input
            id="profile-name"
            type="text"
            value={profileName}
            onChange={(event) => onProfileNameChange(event.target.value)}
            placeholder="Digite seu nome"
          />
        </div>

        <div className="profile-field">
          <label htmlFor="profile-email">E-mail</label>
          <input
            id="profile-email"
            type="email"
            value={profileEmail}
            onChange={(event) => onProfileEmailChange(event.target.value)}
            placeholder="Digite seu e-mail"
          />
        </div>

        <button
          type="button"
          className="profile-save-button"
          onClick={onUpdateProfile}
          disabled={profileLoading}
        >
          {profileLoading ? "Salvando..." : "Salvar alterações"}
        </button>

        {profileMessage && <p className="operation-success">{profileMessage}</p>}
        {profileError && <p className="operation-error" role="alert">{profileError}</p>}
      </div>

      <div className="profile-card">
        <h3>Alterar senha</h3>

        <div className="profile-field">
          <label htmlFor="current-password">Senha atual</label>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => onCurrentPasswordChange(event.target.value)}
          />
        </div>

        <div className="profile-field">
          <label htmlFor="new-password">Nova senha</label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => onNewPasswordChange(event.target.value)}
          />
        </div>

        <div className="profile-field">
          <label htmlFor="confirm-password">Confirmar nova senha</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => onConfirmPasswordChange(event.target.value)}
          />
        </div>

        <button
          type="button"
          className="profile-save-button"
          onClick={onChangePassword}
          disabled={passwordLoading}
        >
          {passwordLoading ? "Alterando..." : "Alterar senha"}
        </button>

        {passwordMessage && <p className="operation-success">{passwordMessage}</p>}
        {passwordError && <p className="operation-error" role="alert">{passwordError}</p>}
      </div>
    </section>
  );
}
