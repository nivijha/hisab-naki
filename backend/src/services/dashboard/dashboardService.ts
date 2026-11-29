import { Prisma } from '@prisma/client';
import type { TransactionWithCustomer, TransactionRepository } from '../../repositories/transactionRepository.js';
import { PrismaTransactionRepository } from '../../repositories/transactionRepository.js';
import { calculateOutstandingAmount, toDecimalString } from '../../utils/ledger.js';
import { createPrismaBusinessNameResolver } from './businessService.js';

const DEFAULT_FALLBACK_BUSINESS_NAME = 'My Business';

export type DashboardSummary = {
  businessName: string;
  todaysSales: string;
  todaysExpenses: string;
  paymentsReceived: string;
  newCredit: string;
  totalOutstanding: string;
  recentTransactions: TransactionWithCustomer[];
};

export type DashboardServiceDependencies = {
  repository: TransactionRepository;
  getBusinessName?: (businessId: string) => Promise<string | null | undefined>;
  now?: () => Date;
  fallbackBusinessName?: string;
};

export function getIndiaTodayBoundary(current: Date): Date {
  const indiaParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(current);
  const value = (type: string) =>
    Number(indiaParts.find((part) => part.type === type)?.value);
  return new Date(Date.UTC(value('year'), value('month') - 1, value('day'), 0, 0, 0, 0) - 5.5 * 60 * 60 * 1000);
}

export function getIndiaTomorrowBoundary(current: Date): Date {
  const start = getIndiaTodayBoundary(current);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
}

function resolveFallbackName(): string {
  const configured = process.env.DASHBOARD_BUSINESS_NAME;
  return configured && configured.trim() ? configured : DEFAULT_FALLBACK_BUSINESS_NAME;
}

export function createDashboardService(dependencies: DashboardServiceDependencies) {
  const {
    repository,
    getBusinessName = async () => undefined,
    now = () => new Date(),
    fallbackBusinessName = resolveFallbackName(),
  } = dependencies;

  async function getDashboardSummary(businessId: string): Promise<DashboardSummary> {
    const current = now();
    const startOfToday = getIndiaTodayBoundary(current);
    const endOfToday = getIndiaTomorrowBoundary(current);

    const transactions = await repository.listForBusiness(businessId);
    const customerGroups = await repository.listCustomerTransactionGroups(businessId);

    const todayTransactions = transactions.filter(
      (transaction) =>
        transaction.occurredAt >= startOfToday &&
        transaction.occurredAt < endOfToday
    );

    const sumByType = (type: 'SALE' | 'EXPENSE' | 'PAYMENT' | 'CREDIT') =>
      todayTransactions
        .filter((transaction) => transaction.type === type)
        .reduce(
          (sum, transaction) => sum.plus(transaction.amount),
          new Prisma.Decimal(0)
        );

    const totalOutstanding = customerGroups.reduce(
      (sum, customer) => sum.plus(calculateOutstandingAmount(customer.transactions)),
      new Prisma.Decimal(0)
    );

    const rawBusinessName = await getBusinessName(businessId);
    const businessName =
      rawBusinessName && rawBusinessName.trim() ? rawBusinessName : fallbackBusinessName;

    return {
      businessName,
      todaysSales: toDecimalString(sumByType('SALE')),
      todaysExpenses: toDecimalString(sumByType('EXPENSE')),
      paymentsReceived: toDecimalString(sumByType('PAYMENT')),
      newCredit: toDecimalString(sumByType('CREDIT')),
      totalOutstanding: toDecimalString(totalOutstanding),
      recentTransactions: transactions.slice(0, 5),
    };
  }

  return { getDashboardSummary };
}

const defaultService = createDashboardService({
  repository: new PrismaTransactionRepository(),
  getBusinessName: createPrismaBusinessNameResolver(),
});

export async function getDashboardSummary(businessId: string): Promise<DashboardSummary> {
  return defaultService.getDashboardSummary(businessId);
}
