/// <reference types="vite/client" />

import type {
  DashboardSummary,
  TransactionListItem,
  CreateTransactionInput,
  UpdateTransactionInput,
  PaymentMethodOption,
  IncomeSourceOption,
  SolydSummary,
  CreateBalanceLoadInput,
  CreateSaleInput,
  RappiSummary,
  CreateRappiShiftInput,
  UpdateRappiShiftInput,
  CreateRappiWithdrawalInput,
  BudgetListItem,
  CreateBudgetInput,
  UpdateBudgetInput,
  SavingsGoalListItem,
  CreateSavingsGoalInput,
  AddSavingsFundsInput
} from '../../shared/types'

export {}

interface CategoryApi {
  id: string
  name: string
  type: 'INCOME' | 'EXPENSE'
  userId: string
}

declare global {
  interface Window {
    api: {
      getCategories: () => Promise<CategoryApi[]>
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
      createRappiWithdrawal: (input: CreateRappiWithdrawalInput) => Promise<void>
      getBudgets: () => Promise<BudgetListItem[]>
      createBudget: (input: CreateBudgetInput) => Promise<void>
      updateBudget: (input: UpdateBudgetInput) => Promise<void>
      deleteBudget: (id: string) => Promise<void>
      getSavingsGoals: () => Promise<SavingsGoalListItem[]>
      createSavingsGoal: (input: CreateSavingsGoalInput) => Promise<void>
      addSavingsFunds: (input: AddSavingsFundsInput) => Promise<void>
      deleteSavingsGoal: (id: string) => Promise<void>
    }
  }
}
