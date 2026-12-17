interface TransferPanelProps {
  account: string;
  amount: string;
  loading: boolean;
  message: string;
  error: string;
  onAccountChange: (value: string) => void;
  onAmountChange: (value: string) => void;
  onTransfer: () => void | Promise<void>;
}

export default function TransferPanel({
  account,
  amount,
  loading,
  message,
  error,
  onAccountChange,
  onAmountChange,
  onTransfer,
}: TransferPanelProps) {
  return (
    <section className="transfer-section" id="transfer">
      <h2>Transferência bancária</h2>
      <div className="transfer-card">
        <label htmlFor="transferAccount">Número da conta de destino</label>
        <input
          id="transferAccount"
          type="text"
          maxLength={8}
          placeholder="Ex: 12345678"
          value={account}
          onChange={(event) => onAccountChange(event.target.value)}
        />
        <label htmlFor="transferAmount">Valor da transferência</label>
        <input
          id="transferAmount"
          type="number"
          min="0.01"
          step="0.01"
          placeholder="Ex: 50.00"
          value={amount}
          onChange={(event) => onAmountChange(event.target.value)}
        />
        <button type="button" disabled={loading} onClick={onTransfer}>
          {loading ? "Transferindo..." : "Confirmar transferência"}
        </button>
        {message && <p className="transfer-success">{message}</p>}
        {error && <p className="transfer-error" role="alert">{error}</p>}
      </div>
    </section>
  );
}
