import { electronAPI } from '@electron-toolkit/preload'
import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc-channels'
import type {
  TransactionListItem,
  CreateTransactionInput,
  UpdateTransactionInput,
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
} from '../shared/types'

const api = {
  getCategories: () => ipcRenderer.invoke(IPC_CHANNELS.GET_CATEGORIES),
  getDashboardSummary: () => ipcRenderer.invoke(IPC_CHANNELS.GET_DASHBOARD_SUMMARY),
  getPaymentMethods: () => ipcRenderer.invoke(IPC_CHANNELS.GET_PAYMENT_METHODS),
  getIncomeSources: () => ipcRenderer.invoke(IPC_CHANNELS.GET_INCOME_SOURCES),
  getTransactions: (): Promise<TransactionListItem[]> =>
    ipcRenderer.invoke(IPC_CHANNELS.GET_TRANSACTIONS),
  createTransaction: (input: CreateTransactionInput): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.CREATE_TRANSACTION, input),
  updateTransaction: (input: UpdateTransactionInput): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_TRANSACTION, input),
  deleteTransaction: (id: string): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.DELETE_TRANSACTION, id),
  getSolydSummary: (): Promise<SolydSummary> => ipcRenderer.invoke(IPC_CHANNELS.GET_SOLYD_SUMMARY),
  createBalanceLoad: (input: CreateBalanceLoadInput): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.CREATE_BALANCE_LOAD, input),
  createSale: (input: CreateSaleInput): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.CREATE_SALE, input),
  getRappiShifts: (): Promise<RappiSummary> => ipcRenderer.invoke(IPC_CHANNELS.GET_RAPPI_SHIFTS),
  createRappiShift: (input: CreateRappiShiftInput): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.CREATE_RAPPI_SHIFT, input),
  updateRappiShift: (input: UpdateRappiShiftInput): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_RAPPI_SHIFT, input),
  deleteRappiShift: (id: string): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.DELETE_RAPPI_SHIFT, id),
  createRappiWithdrawal: (input: CreateRappiWithdrawalInput): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.CREATE_RAPPI_WITHDRAWAL, input),
  getBudgets: (): Promise<BudgetListItem[]> => ipcRenderer.invoke(IPC_CHANNELS.GET_BUDGETS),
  createBudget: (input: CreateBudgetInput): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.CREATE_BUDGET, input),
  updateBudget: (input: UpdateBudgetInput): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_BUDGET, input),
  deleteBudget: (id: string): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.DELETE_BUDGET, id),
  getSavingsGoals: (): Promise<SavingsGoalListItem[]> =>
    ipcRenderer.invoke(IPC_CHANNELS.GET_SAVINGS_GOALS),
  createSavingsGoal: (input: CreateSavingsGoalInput): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.CREATE_SAVINGS_GOAL, input),
  addSavingsFunds: (input: AddSavingsFundsInput): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.ADD_SAVINGS_FUNDS, input),
  deleteSavingsGoal: (id: string): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.DELETE_SAVINGS_GOAL, id)
}
// Custom APIs for renderer

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
