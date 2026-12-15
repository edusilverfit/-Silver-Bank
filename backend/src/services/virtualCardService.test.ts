import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";

jest.doMock("../config/prisma.js", () => ({
  prisma: {
    user: {
      findUnique: jest.fn<(...args: any[]) => Promise<any>>(),
    },
    transaction: {
      findMany: jest.fn<(...args: any[]) => Promise<any>>(),
    },
    virtualCard: {
      findUnique: jest.fn<(...args: any[]) => Promise<any>>(),
      create: jest.fn<(...args: any[]) => Promise<any>>(),
      update: jest.fn<(...args: any[]) => Promise<any>>(),
    },
  },
}));

const { prisma } = require("../config/prisma.js");
const { getOrCreateVirtualCards } = require("./virtualCardService.js");

const mockedPrisma = prisma as {
  user: {
    findUnique: jest.Mock<(...args: any[]) => Promise<any>>;
  };
  transaction: {
    findMany: jest.Mock<(...args: any[]) => Promise<any>>;
  };
  virtualCard: {
    findUnique: jest.Mock<(...args: any[]) => Promise<any>>;
    create: jest.Mock<(...args: any[]) => Promise<any>>;
    update: jest.Mock<(...args: any[]) => Promise<any>>;
  };
};

type TestVirtualCard = {
  id: string;
  modality: string;
  tier: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
};

const userId = "user-123";
const accountId = "account-123";

function configureUser(createdAt: Date, balance: number) {
  mockedPrisma.user.findUnique.mockImplementation((args: {
    select?: { accounts?: unknown };
  }) => {
    if (args.select?.accounts) {
      return Promise.resolve({
        name: "Cliente Silver",
        createdAt,
        accounts: [{ id: accountId, balance }],
      });
    }

    return Promise.resolve({ name: "Cliente Silver" });
  });
}

function makeTransactions(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    amount: 0,
    fromAccountId: null,
    toAccountId: accountId,
    createdAt: new Date("2026-10-01T12:00:00.000Z"),
    id: `transaction-${index}`,
  }));
}

describe("virtualCardService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-15T12:00:00.000Z"));

    mockedPrisma.virtualCard.findUnique.mockResolvedValue(null);
    mockedPrisma.virtualCard.create.mockImplementation(
      (args: { data: Record<string, unknown> }) =>
        Promise.resolve({
          id: `card-${String(args.data.modality).toLowerCase()}`,
          ...args.data,
          status: "ACTIVE",
          createdAt: new Date("2026-12-15T12:00:00.000Z"),
          updatedAt: new Date("2026-12-15T12:00:00.000Z"),
        }),
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("cria automaticamente cartões de débito e pré-pago", async () => {
    configureUser(new Date("2026-11-01T12:00:00.000Z"), 1000);
    mockedPrisma.transaction.findMany.mockResolvedValue([]);

    const cards = (await getOrCreateVirtualCards(
      userId,
    )) as TestVirtualCard[];

    expect(cards).toHaveLength(2);
    expect(cards.map((card) => card.modality)).toEqual(["DEBIT", "PREPAID"]);
    expect(mockedPrisma.virtualCard.create).toHaveBeenCalledTimes(2);
  });

  test("mantém a categoria Classic quando há menos de três transações", async () => {
    configureUser(new Date("2020-01-01T12:00:00.000Z"), 150000);
    mockedPrisma.transaction.findMany.mockResolvedValue(
      makeTransactions(2),
    );

    const cards = (await getOrCreateVirtualCards(
      userId,
    )) as TestVirtualCard[];

    expect(cards.every((card) => card.tier === "CLASSIC")).toBe(true);
  });

  test("limita a categoria pelo tempo de relacionamento", async () => {
    configureUser(new Date("2026-06-15T12:00:00.000Z"), 60000);
    mockedPrisma.transaction.findMany.mockResolvedValue(
      makeTransactions(3),
    );

    const cards = (await getOrCreateVirtualCards(
      userId,
    )) as TestVirtualCard[];

    expect(cards.every((card) => card.tier === "PLATINUM")).toBe(true);
  });

  test("atribui Diamante quando saldo, relacionamento e movimentação atendem aos critérios", async () => {
    configureUser(new Date("2024-01-01T12:00:00.000Z"), 120000);
    mockedPrisma.transaction.findMany.mockResolvedValue(
      makeTransactions(3),
    );

    const cards = (await getOrCreateVirtualCards(
      userId,
    )) as TestVirtualCard[];

    expect(cards.every((card) => card.tier === "DIAMOND")).toBe(true);
  });
});
