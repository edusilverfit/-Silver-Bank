import { randomInt } from "node:crypto";
import { prisma } from "../config/prisma.js";

type CardModality = "DEBIT" | "PREPAID";
type CardTier = "CLASSIC" | "GOLD" | "PLATINUM" | "BLACK" | "DIAMOND";

const tierRank: Record<CardTier, number> = {
  CLASSIC: 0,
  GOLD: 1,
  PLATINUM: 2,
  BLACK: 3,
  DIAMOND: 4,
};

function completedMonthsSince(date: Date, reference = new Date()) {
  let months =
    (reference.getFullYear() - date.getFullYear()) * 12 +
    reference.getMonth() -
    date.getMonth();

  if (reference.getDate() < date.getDate()) {
    months -= 1;
  }

  return Math.max(0, months);
}

async function calculateUserTier(userId: string): Promise<CardTier> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      createdAt: true,
      accounts: {
        select: {
          id: true,
          balance: true,
        },
      },
    },
  });

  if (!user) {
    throw new Error("Usuário não encontrado.");
  }

  if (user.accounts.length === 0) {
    return "CLASSIC";
  }

  const accountIds = user.accounts.map((account) => account.id);
  const currentBalance = user.accounts.reduce(
    (total, account) => total + Number(account.balance),
    0,
  );

  const today = new Date();
  const periodStart = new Date(today);
  periodStart.setHours(0, 0, 0, 0);
  periodStart.setDate(periodStart.getDate() - 89);

  const transactions = await prisma.transaction.findMany({
    where: {
      status: "COMPLETED",
      createdAt: { gte: periodStart },
      OR: [
        { fromAccountId: { in: accountIds } },
        { toAccountId: { in: accountIds } },
      ],
    },
    select: {
      amount: true,
      fromAccountId: true,
      toAccountId: true,
      createdAt: true,
    },
  });

  const deltas = transactions.map((transaction) => {
    const amount = Number(transaction.amount);
    const incoming = transaction.toAccountId
      ? accountIds.includes(transaction.toAccountId)
      : false;
    const outgoing = transaction.fromAccountId
      ? accountIds.includes(transaction.fromAccountId)
      : false;

    return {
      createdAt: transaction.createdAt,
      amount: (incoming ? amount : 0) - (outgoing ? amount : 0),
    };
  });

  let balanceSum = 0;

  for (let day = 0; day < 90; day += 1) {
    const dayEnd = new Date(periodStart);
    dayEnd.setDate(periodStart.getDate() + day);
    dayEnd.setHours(23, 59, 59, 999);

    const changesAfterDay = deltas.reduce(
      (total, delta) =>
        delta.createdAt > dayEnd ? total + delta.amount : total,
      0,
    );

    balanceSum += currentBalance - changesAfterDay;
  }

  const averageBalance = balanceSum / 90;

  let balanceTier: CardTier = "CLASSIC";

  if (averageBalance >= 100000) {
    balanceTier = "DIAMOND";
  } else if (averageBalance >= 50000) {
    balanceTier = "BLACK";
  } else if (averageBalance >= 20000) {
    balanceTier = "PLATINUM";
  } else if (averageBalance >= 5000) {
    balanceTier = "GOLD";
  }

  const relationshipMonths = completedMonthsSince(user.createdAt);
  let relationshipTier: CardTier = "CLASSIC";

  if (relationshipMonths >= 24) {
    relationshipTier = "DIAMOND";
  } else if (relationshipMonths >= 12) {
    relationshipTier = "BLACK";
  } else if (relationshipMonths >= 6) {
    relationshipTier = "PLATINUM";
  } else if (relationshipMonths >= 3) {
    relationshipTier = "GOLD";
  }

  const completedTransactions = transactions.length;

  if (completedTransactions < 3) {
    return "CLASSIC";
  }

  return tierRank[balanceTier] <= tierRank[relationshipTier]
    ? balanceTier
    : relationshipTier;
}

async function getOrCreateCard(
  userId: string,
  modality: CardModality,
) {
  const tier = await calculateUserTier(userId);

  const existingCard = await prisma.virtualCard.findUnique({
    where: {
      userId_modality: { userId, modality },
    },
  });

  if (existingCard) {
    if (existingCard.tier !== tier) {
      return prisma.virtualCard.update({
        where: { id: existingCard.id },
        data: { tier },
      });
    }

    return existingCard;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true },
  });

  if (!user) {
    throw new Error("Usuário não encontrado.");
  }

  const lastFour = String(randomInt(0, 10000)).padStart(4, "0");
  const expirationDate = new Date();
  expirationDate.setFullYear(expirationDate.getFullYear() + 3);

  return prisma.virtualCard.create({
    data: {
      userId,
      lastFour,
      holderName: user.name,
      expiryMonth: expirationDate.getMonth() + 1,
      expiryYear: expirationDate.getFullYear(),
      modality,
      tier,
    },
  });
}

export async function getOrCreateVirtualCard(userId: string) {
  return getOrCreateCard(userId, "DEBIT");
}

export async function getOrCreateVirtualCards(userId: string) {
  const debitCard = await getOrCreateCard(userId, "DEBIT");
  const prepaidCard = await getOrCreateCard(userId, "PREPAID");

  return [debitCard, prepaidCard];
}

export async function blockVirtualCard(userId: string) {
  await getOrCreateVirtualCard(userId);

  return prisma.virtualCard.update({
    where: {
      userId_modality: {
        userId,
        modality: "DEBIT",
      },
    },
    data: { status: "BLOCKED" },
  });
}

export async function unblockVirtualCard(userId: string) {
  await getOrCreateVirtualCard(userId);

  return prisma.virtualCard.update({
    where: {
      userId_modality: {
        userId,
        modality: "DEBIT",
      },
    },
    data: { status: "ACTIVE" },
  });
}
