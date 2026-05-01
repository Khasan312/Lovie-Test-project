import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  name: z.string().min(1, "Name is required").max(100, "Name is too long").optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const createRequestSchema = z.object({
  recipientEmail: z.string().email("Please enter a valid email address"),
  amount: z
    .number()
    .positive("Amount must be greater than $0.00")
    .max(10000, "Maximum request amount is $10,000.00")
    .transform((val) => Math.round(val * 100) / 100),
  note: z.string().max(500, "Note must be 500 characters or less").optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
