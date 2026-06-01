import { z } from 'zod';

/**
 * Esquema de validación para recarga de billetera (Wallet).
 */
export const WalletTopupSchema = z.object({
  amount: z.number().positive("El monto debe ser mayor a cero"),
  description: z.string().min(3, "La descripción es muy corta").max(100),
});

/**
 * Esquema de validación para retiros de fondos (Withdrawal).
 */
export const WithdrawalSchema = z.object({
  amount: z.number().positive("El monto debe ser mayor a cero"),
});

export type WalletTopupInput = z.infer<typeof WalletTopupSchema>;
export type WithdrawalInput = z.infer<typeof WithdrawalSchema>;

