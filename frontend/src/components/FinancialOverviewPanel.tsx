import BankCard from "./bankcard";
import type { VirtualCard } from "../types/dashboard";
import { formatCurrency } from "../utils/dashboard";
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

interface FinancialSummary {
  income: number;
  expenses: number;
}

interface FinancialOverviewPanelProps {
  accountBalance: string;
  accountNumber: string;
  financialSummary: FinancialSummary;
  virtualCard: VirtualCard | null;
  virtualCardLoading: boolean;
  virtualCardError: string;
  virtualCardActionLoading: boolean;
  virtualCardMessage: string;
  onToggleVirtualCard: () => void | Promise<void>;
}

export default function FinancialOverviewPanel({
  accountBalance, accountNumber, financialSummary, virtualCard,
  virtualCardLoading, virtualCardError, virtualCardActionLoading,
  virtualCardMessage, onToggleVirtualCard,
}: FinancialOverviewPanelProps) {
  const chartData = [
    { name: "Entradas", valor: financialSummary.income },
    { name: "Saídas", valor: financialSummary.expenses },
  ];
  const pieData = [
    { name: "Entradas", value: financialSummary.income },
    { name: "Saídas", value: financialSummary.expenses },
  ];
  const chartColors = ["#2ecc71", "#e74c3c"];
  const formatChartCurrency = (value: unknown) =>
    Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <>
      <div className="account-overview">
        <section className="balance-card" id="overview">
          <p>Saldo disponível</p>
          <h2>{formatCurrency(accountBalance)}</h2>
          <p>Conta: {accountNumber}</p>
        </section>
        <div className="virtual-card-container">
          {virtualCardLoading ? (
            <p className="virtual-card-status">Carregando cartão virtual...</p>
          ) : virtualCard ? (
            <>
              <BankCard card={virtualCard} />
              <button type="button" className="virtual-card-action"
                onClick={onToggleVirtualCard} disabled={virtualCardActionLoading}>
                {virtualCardActionLoading ? "Atualizando..." :
                  virtualCard.status === "ACTIVE" ? "Bloquear cartão" : "Desbloquear cartão"}
              </button>
              {virtualCardMessage && <p className="operation-success">{virtualCardMessage}</p>}
              {virtualCardError && <p className="operation-error" role="alert">{virtualCardError}</p>}
            </>
          ) : (
            <p className="operation-error" role="alert">
              {virtualCardError || "Não foi possível carregar o cartão virtual."}
            </p>
          )}
        </div>
      </div>

      <section className="financial-section" id="financial">
        <div className="section-heading">
          <h2>Resumo financeiro</h2>
          <p>Acompanhe suas movimentações financeiras</p>
        </div>
        <div className="financial-summary">
          <div className="summary-card income-card">
            <span>Total de entradas</span>
            <h3>{financialSummary.income.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</h3>
          </div>
          <div className="summary-card expense-card">
            <span>Total de saídas</span>
            <h3>{financialSummary.expenses.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</h3>
          </div>
        </div>
        <div className="financial-charts">
          <div className="chart-card">
            <h3>Entradas x Saídas</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} layout="vertical" barCategoryGap="35%" barGap={12}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis type="number" stroke="#aaa" />
                <YAxis type="category" dataKey="name" stroke="#aaa" width={75} />
                <Tooltip formatter={(value) => formatChartCurrency(value)} />
                <Bar dataKey="valor" barSize={30} radius={[0, 6, 6, 0]}>
                  {chartData.map((entry, index) => <Cell key={entry.name} fill={chartColors[index]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-card">
            <h3>Distribuição financeira</h3>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                  {pieData.map((entry, index) => <Cell key={entry.name} fill={chartColors[index]} />)}
                </Pie>
                <Tooltip formatter={(value) => formatChartCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </>
  );
}
