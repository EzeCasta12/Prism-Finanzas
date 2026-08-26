export interface DashboardSummary {
  balanceArs: number
  totalIncomeArs: number
  totalExpenseArs: number
  recentTransactions: {
    id: string
    type: 'INCOME' | 'EXPENSE'
    amountArs: number
    date: string
    description: string | null
    categoryName: string
  }[]
  expensesByCategory: {
    categoryName: string
    amountArs: number
  }[]
}

export interface PaymentMethodOption {
  id: string
  name: string
}

export interface IncomeSourceOption {
  id: string
  name: string
}

export interface TransactionListItem {
  id: string
  type: 'INCOME' | 'EXPENSE'
  amountArs: number
  date: string
  description: string | null
  categoryId: string
  categoryName: string
  paymentMethodId: string | null
  paymentMethodName: string | null
  incomeSourceId: string | null
  incomeSourceName: string | null
}

export interface CreateTransactionInput {
  type: 'INCOME' | 'EXPENSE'
  amountArs: number
  date: string
  description?: string
  categoryId: string
  paymentMethodId?: string
  incomeSourceId?: string
}

export interface UpdateTransactionInput extends CreateTransactionInput {
  id: string
}

export interface SolydSummary {
  currentUsdMicro: number
  balanceLoads: {
    id: string
    amountArs: number
    amountUsdMicro: number
    date: string
  }[]
  sales: {
    id: string
    serviceType: 'SEGUIDORES' | 'LIKES' | 'VISTAS'
    platform: 'INSTAGRAM' | 'TIKTOK' | 'FACEBOOK'
    quantity: number
    costUsdMicro: number
    profitArs: number
    date: string
  }[]
}

export interface CreateBalanceLoadInput {
  amountArs: number
  amountUsd: number
  date: string
  categoryId: string
}

export interface CreateSaleInput {
  serviceType: 'SEGUIDORES' | 'LIKES' | 'VISTAS'
  platform: 'INSTAGRAM' | 'TIKTOK' | 'FACEBOOK'
  quantity: number
  costUsd: number
  profitArs: number
  date: string
  categoryId: string
}

export interface RappiShiftListItem {
  id: string
  date: string
  earningsArs: number
  orders: number
  hoursWorked: number
  distanceKm: number
  cashCollectedArs: number | null
}

export interface CreateRappiShiftInput {
  date: string
  earningsArs: number
  orders: number
  hoursWorked: number
  distanceKm: number
  cashCollectedArs?: number
}

export interface UpdateRappiShiftInput extends CreateRappiShiftInput {
  id: string
}

export interface RappiSummary {
  totalEarningsArs: number
  totalOrders: number
  totalHours: number
  totalDistanceKm: number
  avgEarningsPerHour: number
  avgEarningsPerOrder: number
  walletBalanceArs: number
  shifts: RappiShiftListItem[]
}

export interface CreateRappiWithdrawalInput {
  amountArs: number
  date: string
  categoryId: string
}

export interface BudgetListItem {
  id: string
  categoryId: string
  categoryName: string
  amountArs: number
  month: number
  year: number
  spentArs: number
  remainingArs: number
  percentUsed: number
}

export interface CreateBudgetInput {
  categoryId: string
  amountArs: number
  month: number
  year: number
}

export interface UpdateBudgetInput {
  id: string
  amountArs: number
}
export interface SavingsGoalListItem {
  id: string
  name: string
  targetAmountArs: number
  currentAmountArs: number
  targetDate: string | null
  progressPercent: number
}

export interface CreateSavingsGoalInput {
  name: string
  targetAmountArs: number
  targetDate?: string
}

export interface AddSavingsFundsInput {
  id: string
  amountArs: number
}
