import { z } from 'zod';

export const createPreviewSchema = z.object({
  transcript: z.string().min(1, 'Transcript is required.'),
});

export const previewIdParamSchema = z.object({
  id: z.string().min(1, 'Preview ID is required.'),
});

export const resolvePreviewCustomerSchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required.'),
});

export const createPreviewCustomerSchema = z.object({
  name: z.string().trim().min(1).optional(),
});

export const resolvePreviewClarificationSchema = z.object({
  transactionType: z.enum(['ADD_CREDIT', 'ADD_EXPENSE']).optional(),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'OTHER']).optional(),
}).refine(
  (selection) => selection.transactionType !== undefined || selection.paymentMethod !== undefined,
  'Select a transaction type or payment method.'
);
