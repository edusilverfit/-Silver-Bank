export type DashboardPage =
  | "overview"
  | "operations"
  | "transfers"
  | "pix"
  | "statement"
  | "profile"
  | "security"
  | "about";

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Account {
  id: string;
  accountNumber: string;
  balance: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: string;
  status: string;
  amount: string;
  description: string | null;
  createdAt: string;
  fromAccountId: string | null;
  toAccountId: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PixKey {
  id: string;
  type: string;
  key: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  readAt: string | null;
  createdAt: string;
}

export interface VirtualCard {
  id: string;
  lastFour: string;
  holderName: string;
  expiryMonth: number;
  expiryYear: number;
  status: "ACTIVE" | "BLOCKED";
  createdAt: string;
  updatedAt: string;
}

export interface SecurityActivity {
  id: string;
  type: string;
  description: string;
  createdAt: string;
  userId: string;
}

export interface DashboardProps {
  onLogout: () => void;
}
