import PDFDocument from "pdfkit";
import type { Response } from "express";

interface StatementAccount {
  id: string;
  accountNumber: string;
  user: { name: string };
}

interface StatementTransaction {
  type: string;
  status: string;
  amount: { toString(): string } | number | string;
  description: string | null;
  createdAt: Date;
  fromAccountId: string | null;
  toAccountId: string | null;
}

interface StatementSummary {
  totalIncome: number;
  totalExpenses: number;
  currentBalance: number;
}

export function generateAccountStatementPdf(
  res: Response,
  account: StatementAccount,
  transactions: StatementTransaction[],
  summary: StatementSummary
): void {
  const { totalIncome, totalExpenses, currentBalance } = summary;
  const formatBRL = (value: number) =>
    value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

    const doc = new PDFDocument({
        size: "A4",
        margin: 50,
        bufferPages: true,
      });
  
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="silver-bank-extrato.pdf"'
      );
  
      doc.pipe(res);
  
      // Cabeçalho
      doc
        .fontSize(24)
        .fillColor("#D4AF37")
        .text("SILVER BANK", { align: "center" });
  
      doc.moveDown();
  
      doc
        .fontSize(16)
        .fillColor("#000000")
        .text("Extrato Bancário", { align: "center" });
  
      doc.moveDown();
  
      // Dados da conta
      doc.fontSize(10).text(`Titular: ${account.user.name}`);
      doc.text(`Conta: ${account.accountNumber}`);
      doc.text(`Data de emissão: ${new Date().toLocaleDateString("pt-BR")}`);
  
      doc.moveDown();
  
      // Resumo financeiro
  doc
    .fontSize(14)
    .fillColor("#D4AF37")
    .text("Resumo Financeiro");
  
  doc.moveDown(0.5);
  
  doc
    .fontSize(10)
    .fillColor("#000000")
    .text(`Total de entradas: ${formatBRL(totalIncome)}`);
  
  doc.text(`Total de saídas: ${formatBRL(totalExpenses)}`);
  
  doc.text(`Saldo atual: ${formatBRL(currentBalance)}`);
  
  doc.moveDown();
  
  doc
    .moveTo(50, doc.y)
    .lineTo(545, doc.y)
    .strokeColor("#D4AF37")
    .stroke();
  
  doc.moveDown();
  
      doc
        .fontSize(12)
        .fillColor("#D4AF37")
        .text("Histórico de Transações");
  
      doc.moveDown();
  
      // Transações
      const typeLabels: Record<string, string> = {
    DEPOSIT: "Depósito",
    WITHDRAWAL: "Saque",
    PIX: "Pix",
    TRANSFER: "Transferência",
  };
  
  const statusLabels: Record<string, string> = {
    COMPLETED: "Concluída",
    PENDING: "Pendente",
    FAILED: "Falhou",
  };
  
  transactions.forEach((transaction) => {
    const direction =
      transaction.toAccountId === account.id ? "Entrada" : "Saída";
  
    const amount = formatBRL(Number(transaction.amount));
  
    const date = new Date(transaction.createdAt).toLocaleDateString(
      "pt-BR"
    );
  
    doc
      .fontSize(9)
      .fillColor("#000000")
      .text(
        `${date} | ${direction} | ${
          typeLabels[transaction.type] || transaction.type
        }`
      );
  
    doc
      .fontSize(8)
      .fillColor("#555555")
      .text(
        `Valor: ${amount} | Status: ${
          statusLabels[transaction.status] || transaction.status
        }`
      );
  
    if (transaction.description) {
      doc
        .fontSize(8)
        .fillColor("#777777")
        .text(`Descrição: ${transaction.description}`);
    }
  
    doc.moveDown(0.7);
  
    doc
      .moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .strokeColor("#DDDDDD")
      .stroke();
  
    doc.moveDown(0.7);
  });
  
      // Numeração das páginas
  const pageRange = doc.bufferedPageRange();
  
  for (
    let page = pageRange.start;
    page < pageRange.start + pageRange.count;
    page++
  ) {
    doc.switchToPage(page);
  
    doc
      .fontSize(8)
      .fillColor("#888888")
      .text(
        `Silver Bank | Página ${page + 1} de ${pageRange.count}`,
        50,
        780,
        {
          width: 495,
          align: "center",
        }
      );
  }
  
  doc.end();
}
