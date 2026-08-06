import { z } from "zod";

const text = (min = 2, max = 120) => z.string().trim().min(min).max(max);
export const memberSchema = z.object({ fullName: text(), nationalId: text(5, 30), phone: text(7, 20), email: z.string().trim().email().optional().or(z.literal("")), branch: text(2, 60).default("Nairobi"), address: z.string().trim().max(200).optional().default("") });
export const loanSchema = z.object({ memberId: z.string().trim().min(12).max(30), product: z.enum(["Business Loan", "Emergency Loan", "Development Loan", "School Fees Loan"]), principal: z.coerce.number().positive().max(100_000_000), annualRate: z.coerce.number().min(0).max(100).default(12), termMonths: z.coerce.number().int().min(1).max(120), purpose: z.string().trim().min(3).max(300) });
export const repaymentSchema = z.object({ loanId: z.string().trim().min(12).max(30), amount: z.coerce.number().positive().max(100_000_000), reference: text(3, 80), method: z.enum(["M-Pesa", "Bank Transfer", "Cash", "Standing Order"]) });
export const savingsSchema = z.object({ memberId: z.string().trim().min(12).max(30), amount: z.coerce.number().positive().max(100_000_000), type: z.enum(["deposit", "withdrawal"]), reference: text(3, 80), method: z.enum(["M-Pesa", "Bank Transfer", "Cash", "Payroll"]) });
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(8).max(200) });

export function parseJson<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new Error(result.error.issues[0]?.message || "Invalid request");
  return result.data;
}

export function serialise<T>(value: T): T { return JSON.parse(JSON.stringify(value)); }
export function sequence(prefix: string) { return `${prefix}-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`; }
