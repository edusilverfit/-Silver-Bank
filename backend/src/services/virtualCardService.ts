import { randomInt } from "node:crypto";
import { prisma } from "../config/prisma.js";

export async function getOrCreateVirtualCard(userId: string) {
  const existingCard = await prisma.virtualCard.findUnique({
    where: {
      userId_modality: {
        userId,
        modality: "DEBIT",
      },
    },
  });

  if (existingCard) {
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
      modality: "DEBIT",
      tier: "CLASSIC",
    },
  });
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
    data: {
      status: "BLOCKED",
    },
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
    data: {
      status: "ACTIVE",
    },
  });
}