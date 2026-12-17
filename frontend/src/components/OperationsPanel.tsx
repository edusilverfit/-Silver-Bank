interface OperationsPanelProps {
  amount: string;
  loading: boolean;
  message: string;
  error: string;
  onAmountChange: (value: string) => void;
  onOperation: (type: "deposit" | "withdraw") => void;
}

export default function OperationsPanel({
  amount, loading, message, error, onAmountChange, onOperation,
}: OperationsPanelProps) {
  return (
    <section className="operations-section" id="operations">
      <h2>Operações bancárias</h2>
      <div className="operation-card">
        <label htmlFor="amount">Valor da operação</label>
        <input id="amount" type="number" min="0.01" step="0.01"
          placeholder="Ex: 150.00" value={amount}
          onChange={(event) => onAmountChange(event.target.value)} />
        <div className="operation-buttons">
          <button type="button" disabled={loading} onClick={() => onOperation("deposit")}>
            {loading ? "Processando..." : "Depositar"}
          </button>
          <button type="button" className="withdraw-button" disabled={loading}
            onClick={() => onOperation("withdraw")}>
            {loading ? "Processando..." : "Sacar"}
          </button>
        </div>
        {message && <p className="operation-success">{message}</p>}
        {error && <p className="operation-error" role="alert">{error}</p>}
      </div>
    </section>
  );
}
