import { ElectronAPI } from '@electron-toolkit/preload'
import { Category } from '../generated/prisma/client'
import type {
  DashboardSummary,
  TransactionListItem,
  CreateTransactionInput,
  UpdateTransactionInput,
  SolydSummary,
  CreateBalanceLoadInput,
  CreateSaleInput,
  RappiSummary,
  CreateRappiShiftInput,
  UpdateRappiShiftInput,
  PaymentMethodOption,
  IncomeSourceOption
} from '../shared/types'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      getCategories: () => Promise<Category[]>
      getDashboardSummary: () => Promise<DashboardSummary>
      getPaymentMethods: () => Promise<PaymentMethodOption[]>
      getIncomeSources: () => Promise<IncomeSourceOption[]>
      getTransactions: () => Promise<TransactionListItem[]>
      createTransaction: (input: CreateTransactionInput) => Promise<void>
      updateTransaction: (input: UpdateTransactionInput) => Promise<void>
      deleteTransaction: (id: string) => Promise<void>
      getSolydSummary: () => Promise<SolydSummary>
      createBalanceLoad: (input: CreateBalanceLoadInput) => Promise<void>
      createSale: (input: CreateSaleInput) => Promise<void>
      getRappiShifts: () => Promise<RappiSummary>
      createRappiShift: (input: CreateRappiShiftInput) => Promise<void>
      updateRappiShift: (input: UpdateRappiShiftInput) => Promise<void>
      deleteRappiShift: (id: string) => Promise<void>
      getBudgets: () => Promise<BudgetListItem[]>
      createBudget: (input: CreateBudgetInput) => Promise<void>
      updateBudget: (input: UpdateBudgetInput) => Promise<void>
      deleteBudget: (id: string) => Promise<void>
    }
  }
}
