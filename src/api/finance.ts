import { apiFetch, downloadFile } from "@/lib/api";

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

// Scholarships
export type ScholarshipType = "Percent" | "Fixed";

export interface ScholarshipScheme {
  id: string;
  name: string;
  type: ScholarshipType;
  value: number;
  description: string | null;
  isActive: boolean;
  activeAwards: number;
}

export interface ScholarshipAward {
  id: string;
  schemeId: string;
  schemeName: string;
  childId: string;
  childName: string;
  validFrom: string;
  validTo: string | null;
  note: string | null;
  revokedAtUtc: string | null;
}

export interface ScholarshipChild {
  id: string;
  name: string;
  parentName: string;
}

export interface InvoiceDiscount {
  id: string;
  invoiceNumber: string;
  currency: string;
  childName: string;
  schemeName: string;
  originalAmount: number;
  discountAmount: number;
  createdAtUtc: string;
}

export type SchemeInput = Pick<ScholarshipScheme, "name" | "type" | "value" | "isActive"> & { description?: string };

export const listSchemes = () => apiFetch<ScholarshipScheme[]>("/api/scholarships/schemes");
export const saveScheme = (id: string | null, input: SchemeInput) =>
  apiFetch<ScholarshipScheme>(`/api/scholarships/schemes${id ? `/${id}` : ""}`, json(id ? "PUT" : "POST", input));
export const listAwards = () => apiFetch<ScholarshipAward[]>("/api/scholarships/awards");
export const awardScholarship = (input: { schemeId: string; childId: string; validFrom: string; validTo: string | null; note?: string }) =>
  apiFetch<ScholarshipAward>("/api/scholarships/awards", json("POST", input));
export const revokeAward = (id: string) => apiFetch<void>(`/api/scholarships/awards/${id}/revoke`, { method: "POST" });
export const searchScholarshipChildren = (search: string) =>
  apiFetch<ScholarshipChild[]>(`/api/scholarships/children?search=${encodeURIComponent(search)}`);
export const listDiscounts = () => apiFetch<InvoiceDiscount[]>("/api/scholarships/discounts");

// Promise to pay
export type PromiseStatus = "Open" | "Kept" | "Broken";

export interface PaymentPromise {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  parentName: string;
  currency: string;
  promisedDate: string;
  amount: number;
  note: string | null;
  status: PromiseStatus;
}

export interface OverdueInvoice {
  invoiceId: string;
  invoiceNumber: string;
  parentName: string;
  parentPhone: string | null;
  childName: string | null;
  currency: string;
  outstanding: number;
  dueDate: string;
  daysOverdue: number;
  promise: PaymentPromise | null;
}

export interface OverdueQueue {
  invoices: OverdueInvoice[];
  promises: PaymentPromise[];
  outstandingInr: number;
  recoveredInr: number;
}

export const getOverdueQueue = () => apiFetch<OverdueQueue>("/api/payment-promises/queue");
export const createPromise = (input: { invoiceId: string; promisedDate: string; amount: number; note?: string }) =>
  apiFetch<PaymentPromise>("/api/payment-promises", json("POST", input));
export const setPromiseStatus = (id: string, status: PromiseStatus) =>
  apiFetch<void>(`/api/payment-promises/${id}/status`, json("PUT", { status }));

// Expenses
export interface ExpenseCategory {
  id: string;
  name: string;
}

export interface Expense {
  id: string;
  categoryId: string;
  categoryName: string;
  spentOn: string;
  amount: number;
  payee: string | null;
  paymentMode: string | null;
  note: string | null;
}

export interface ExpenseList {
  items: Expense[];
  total: number;
  byCategory: { categoryName: string; total: number }[];
}

export interface ExpenseFilters {
  from?: string;
  to?: string;
  categoryId?: string;
  search?: string;
}

export type ExpenseInput = { categoryId: string; spentOn: string; amount: number; payee?: string; paymentMode?: string; note?: string };

export function expenseQuery(filters: ExpenseFilters): string {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value?.trim()) query.set(key, value.trim());
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

export const listExpenses = (filters: ExpenseFilters) => apiFetch<ExpenseList>(`/api/expenses${expenseQuery(filters)}`);
export const exportExpenses = (filters: ExpenseFilters) => downloadFile(`/api/expenses/export${expenseQuery(filters)}`, "expenses.csv");
export const listExpenseCategories = () => apiFetch<ExpenseCategory[]>("/api/expenses/categories");
export const createExpenseCategory = (name: string) => apiFetch<ExpenseCategory>("/api/expenses/categories", json("POST", { name }));
export const saveExpense = (id: string | null, input: ExpenseInput) =>
  apiFetch<void>(`/api/expenses${id ? `/${id}` : ""}`, json(id ? "PUT" : "POST", input));
export const deleteExpense = (id: string) => apiFetch<void>(`/api/expenses/${id}`, { method: "DELETE" });
