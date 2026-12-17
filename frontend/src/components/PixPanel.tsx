import type { PixKey } from "../types/dashboard";

interface PixPanelProps {
  pixKey: string;
  pixAmount: string;
  pixLoading: boolean;
  pixMessage: string;
  pixError: string;
  onPixKeyChange: (value: string) => void;
  onPixAmountChange: (value: string) => void;
  onPix: () => void | Promise<void>;
  pixKeys: PixKey[];
  newPixKey: string;
  pixKeyType: string;
  pixKeyLoading: boolean;
  pixKeyMessage: string;
  pixKeyError: string;
  onNewPixKeyChange: (value: string) => void;
  onPixKeyTypeChange: (value: string) => void;
  onCreatePixKey: () => void | Promise<void>;
  onDeletePixKey: (id: string) => void | Promise<void>;
}

export default function PixPanel({
  pixKey, pixAmount, pixLoading, pixMessage, pixError,
  onPixKeyChange, onPixAmountChange, onPix,
  pixKeys, newPixKey, pixKeyType, pixKeyLoading, pixKeyMessage, pixKeyError,
  onNewPixKeyChange, onPixKeyTypeChange, onCreatePixKey, onDeletePixKey,
}: PixPanelProps) {
  return (
    <>
      <section className="pix-section">
        <h2>Enviar Pix</h2>
        <div className="pix-card">
          <label htmlFor="pixKey">Chave Pix do destinatário</label>
          <input id="pixKey" type="text" placeholder="Digite a chave Pix"
            value={pixKey} onChange={(event) => onPixKeyChange(event.target.value)} />
          <label htmlFor="pixAmount">Valor do Pix</label>
          <input id="pixAmount" type="number" min="0.01" step="0.01"
            placeholder="Ex: 30.00" value={pixAmount}
            onChange={(event) => onPixAmountChange(event.target.value)} />
          <button type="button" disabled={pixLoading} onClick={onPix}>
            {pixLoading ? "Enviando Pix..." : "Enviar Pix"}
          </button>
          {pixMessage && <p className="pix-success">{pixMessage}</p>}
          {pixError && <p className="pix-error" role="alert">{pixError}</p>}
        </div>
      </section>

      <section className="pix-keys-section" id="pix-keys">
        <h2>Minhas chaves Pix</h2>
        <div className="pix-keys-card">
          <h3>Cadastrar nova chave</h3>
          <label htmlFor="pixKeyType">Tipo da chave</label>
          <select id="pixKeyType" value={pixKeyType}
            onChange={(event) => onPixKeyTypeChange(event.target.value)}>
            <option value="EMAIL">E-mail</option>
            <option value="CPF">CPF</option>
            <option value="PHONE">Telefone</option>
          </select>
          <label htmlFor="newPixKey">Chave Pix</label>
          <input id="newPixKey" type="text" placeholder="Digite sua chave Pix"
            value={newPixKey} onChange={(event) => onNewPixKeyChange(event.target.value)} />
          <button type="button" disabled={pixKeyLoading} onClick={onCreatePixKey}>
            {pixKeyLoading ? "Processando..." : "Cadastrar chave"}
          </button>
          {pixKeyMessage && <p className="pix-key-success">{pixKeyMessage}</p>}
          {pixKeyError && <p className="pix-key-error" role="alert">{pixKeyError}</p>}
        </div>

        <div className="registered-keys">
          <h3>Chaves cadastradas</h3>
          {pixKeys.length === 0 ? (
            <p className="empty-statement">Você ainda não possui chaves Pix cadastradas.</p>
          ) : (
            pixKeys.map((key) => (
              <article className="pix-key-item" key={key.id}>
                <div><strong>{key.type}</strong><p>{key.key}</p></div>
                <button type="button" disabled={pixKeyLoading}
                  onClick={() => onDeletePixKey(key.id)}>Excluir</button>
              </article>
            ))
          )}
        </div>
      </section>
    </>
  );
}
