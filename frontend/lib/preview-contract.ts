import { readInrAmount } from './inr';

export type PreviewType = 'CREDIT' | 'PAYMENT' | 'SALE' | 'EXPENSE';
export type PreviewPaymentMethod = 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'OTHER';
export type ClarificationTransactionType = 'ADD_CREDIT' | 'ADD_EXPENSE';

export type PreviewCustomerCandidate = { id: string; name: string; phone: string | null };
export type PreviewCustomerResolution = {
  status: 'matched' | 'unknown' | 'ambiguous' | 'not_required' | 'created';
  requestedName?: string;
  customerId?: string;
  customerName?: string;
  candidates: PreviewCustomerCandidate[];
  requiresCustomerCreationApproval?: boolean;
  requiresCustomerDisambiguation?: boolean;
};

export type TransactionPreview = {
  id: string;
  businessId: string;
  intent: string;
  customerName?: string;
  customerId?: string;
  amount?: string;
  type?: PreviewType;
  paymentMethod?: PreviewPaymentMethod;
  description?: string;
  originalTranscript?: string;
  clarificationOptions?: ClarificationTransactionType[];
  confidence: number;
  missingFields: string[];
  customerResolution?: PreviewCustomerResolution;
  readyForConfirmation: boolean;
  state: 'pending' | 'confirming' | 'confirmed' | 'cancelled';
  createdAt: string;
};

const writeTypes = new Set<PreviewType>(['CREDIT', 'PAYMENT', 'SALE', 'EXPENSE']);
const intentType: Record<string, PreviewType> = {
  ADD_CREDIT: 'CREDIT', RECORD_PAYMENT: 'PAYMENT', ADD_SALE: 'SALE', ADD_EXPENSE: 'EXPENSE',
};
const intents = new Set([
  'ADD_CREDIT', 'RECORD_PAYMENT', 'ADD_SALE', 'ADD_EXPENSE',
  'CLARIFICATION_REQUIRED',
  'GET_BALANCE', 'GET_TOTAL_OUTSTANDING', 'GET_TODAY_TRANSACTIONS', 'GET_CUSTOMER_TRANSACTIONS',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function normalizeTransactionPreview(value: unknown, expectedBusinessId: string): TransactionPreview | null {
  if (!isRecord(value)
    || typeof value.id !== 'string' || !value.id.trim()
    || value.businessId !== expectedBusinessId
    || typeof value.intent !== 'string' || !intents.has(value.intent)
    || typeof value.confidence !== 'number' || !Number.isFinite(value.confidence) || value.confidence < 0 || value.confidence > 1
    || !Array.isArray(value.missingFields) || !value.missingFields.every(field => typeof field === 'string')
    || typeof value.readyForConfirmation !== 'boolean'
    || !['pending', 'confirming', 'confirmed', 'cancelled'].includes(String(value.state))
    || typeof value.createdAt !== 'string' || !Number.isFinite(Date.parse(value.createdAt))) return null;

  if (value.customerName !== undefined && value.customerName !== null && typeof value.customerName !== 'string') return null;
  if (value.customerId !== undefined && value.customerId !== null && typeof value.customerId !== 'string') return null;
  const amount = typeof value.amount === 'string' ? value.amount : undefined;
  if (value.amount !== undefined && value.amount !== null
    && (amount === undefined || readInrAmount(amount) === null || amount.startsWith('-'))) return null;
  if (value.type !== undefined && value.type !== null && (typeof value.type !== 'string' || !writeTypes.has(value.type as PreviewType))) return null;
  if (value.paymentMethod !== undefined && value.paymentMethod !== null
    && !['CASH', 'UPI', 'BANK_TRANSFER', 'OTHER'].includes(String(value.paymentMethod))) return null;
  if (value.description !== undefined && value.description !== null && typeof value.description !== 'string') return null;
  if (value.originalTranscript !== undefined && value.originalTranscript !== null && typeof value.originalTranscript !== 'string') return null;
  if (value.clarificationOptions !== undefined && value.clarificationOptions !== null
    && (!Array.isArray(value.clarificationOptions)
      || !value.clarificationOptions.every(option => option === 'ADD_CREDIT' || option === 'ADD_EXPENSE'))) return null;
  if (value.intent === 'CLARIFICATION_REQUIRED'
    && (!Array.isArray(value.clarificationOptions)
      || !value.clarificationOptions.includes('ADD_CREDIT')
      || !value.clarificationOptions.includes('ADD_EXPENSE'))) return null;
  const expectedType = intentType[value.intent];
  if ((expectedType && value.type !== undefined && value.type !== null && value.type !== expectedType)
    || (!expectedType && value.type !== undefined && value.type !== null)) return null;

  let customerResolution: PreviewCustomerResolution | undefined;
  if (value.customerResolution !== undefined && value.customerResolution !== null) {
    if (!isRecord(value.customerResolution)) return null;
    const cr = value.customerResolution;
    if (!['matched', 'unknown', 'ambiguous', 'not_required', 'created'].includes(String(cr.status))) return null;
    if (!Array.isArray(cr.candidates) || !cr.candidates.every((c) => isRecord(c) && typeof c.id === 'string' && typeof c.name === 'string' && (c.phone === null || typeof c.phone === 'string'))) return null;
    if (cr.requestedName !== undefined && cr.requestedName !== null && typeof cr.requestedName !== 'string') return null;
    if (cr.customerId !== undefined && cr.customerId !== null && typeof cr.customerId !== 'string') return null;
    if (cr.customerName !== undefined && cr.customerName !== null && typeof cr.customerName !== 'string') return null;
    customerResolution = {
      status: cr.status as PreviewCustomerResolution['status'],
      candidates: cr.candidates as PreviewCustomerCandidate[],
      ...(typeof cr.requestedName === 'string' ? { requestedName: cr.requestedName } : {}),
      ...(typeof cr.customerId === 'string' ? { customerId: cr.customerId } : {}),
      ...(typeof cr.customerName === 'string' ? { customerName: cr.customerName } : {}),
      ...(cr.requiresCustomerCreationApproval === true ? { requiresCustomerCreationApproval: true } : {}),
      ...(cr.requiresCustomerDisambiguation === true ? { requiresCustomerDisambiguation: true } : {}),
    };
  }

  const requiresCustomer = ['ADD_CREDIT', 'RECORD_PAYMENT'].includes(value.intent);
  const customerResolved = !requiresCustomer || customerResolution?.status === 'matched' || customerResolution?.status === 'created';
  const requiresPaymentMethod = ['RECORD_PAYMENT', 'ADD_EXPENSE'].includes(value.intent);
  const amountIsPositive = amount !== undefined && /[1-9]/.test(amount);
  if (value.readyForConfirmation && (!expectedType || value.type !== expectedType || !amountIsPositive
    || (requiresCustomer && !value.customerName) || !customerResolved
    || (requiresCustomer && typeof value.customerId !== 'string')
    || (requiresPaymentMethod && !value.paymentMethod)
    || value.missingFields.length > 0 || value.confidence <= 0)) return null;

  return {
    id: value.id,
    businessId: value.businessId,
    intent: value.intent,
    ...(typeof value.customerName === 'string' ? { customerName: value.customerName } : {}),
    ...(typeof value.customerId === 'string' ? { customerId: value.customerId } : {}),
    ...(amount !== undefined ? { amount } : {}),
    ...(typeof value.type === 'string' && writeTypes.has(value.type as PreviewType) ? { type: value.type as PreviewType } : {}),
    ...(typeof value.paymentMethod === 'string' && ['CASH', 'UPI', 'BANK_TRANSFER', 'OTHER'].includes(value.paymentMethod)
      ? { paymentMethod: value.paymentMethod as PreviewPaymentMethod }
      : {}),
    ...(typeof value.description === 'string' ? { description: value.description } : {}),
    ...(typeof value.originalTranscript === 'string' ? { originalTranscript: value.originalTranscript } : {}),
    ...(Array.isArray(value.clarificationOptions)
      ? { clarificationOptions: value.clarificationOptions as ClarificationTransactionType[] }
      : {}),
    confidence: value.confidence,
    missingFields: value.missingFields,
    ...(customerResolution ? { customerResolution } : {}),
    readyForConfirmation: value.readyForConfirmation,
    state: value.state as TransactionPreview['state'],
    createdAt: value.createdAt,
  };
}

export function isSupportedPreviewWrite(preview: TransactionPreview): boolean {
  const requiresCustomer = preview.intent === 'ADD_CREDIT' || preview.intent === 'RECORD_PAYMENT';
  const customerResolved = !requiresCustomer || preview.customerResolution?.status === 'matched' || preview.customerResolution?.status === 'created';
  const requiresPaymentMethod = preview.intent === 'RECORD_PAYMENT' || preview.intent === 'ADD_EXPENSE';
  return ['ADD_CREDIT', 'RECORD_PAYMENT', 'ADD_SALE', 'ADD_EXPENSE'].includes(preview.intent)
    && preview.confidence > 0
    && preview.type !== undefined
    && preview.readyForConfirmation
    && preview.state === 'pending'
    && preview.missingFields.length === 0
    && (!requiresCustomer || (Boolean(preview.customerName) && Boolean(preview.customerId) && customerResolved))
    && (!requiresPaymentMethod || Boolean(preview.paymentMethod))
    && typeof preview.amount === 'string' && /[1-9]/.test(preview.amount);
}

