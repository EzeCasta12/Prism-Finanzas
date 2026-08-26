import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { prisma, ensureSeedData } from './db'
import { IPC_CHANNELS } from '../shared/ipc-channels'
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
  CreateRappiWithdrawalInput,
  BudgetListItem,
  CreateBudgetInput,
  UpdateBudgetInput,
  SavingsGoalListItem,
  CreateSavingsGoalInput,
  AddSavingsFundsInput
} from '../shared/types'

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(async () => {
  // Las migraciones y el seed automático ya se resuelven al importar './db'
  // (ver runMigrationsIfNeeded dentro de db.ts, que solo actúa en la app empaquetada).
  await ensureSeedData()

  electronApp.setAppUserModelId('com.electron')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  ipcMain.on('ping', () => console.log('pong'))

  ipcMain.handle(IPC_CHANNELS.GET_CATEGORIES, async () => {
    return prisma.category.findMany()
  })

  ipcMain.handle(IPC_CHANNELS.GET_SAVINGS_GOALS, async (): Promise<SavingsGoalListItem[]> => {
    const user = await prisma.user.findFirst()
    if (!user) return []

    const goals = await prisma.savingsGoal.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    })

    return goals.map((g) => ({
      id: g.id,
      name: g.name,
      targetAmountArs: g.targetAmountArs / 100,
      currentAmountArs: g.currentAmountArs / 100,
      targetDate: g.targetDate ? g.targetDate.toISOString() : null,
      progressPercent:
        g.targetAmountArs > 0 ? Math.min((g.currentAmountArs / g.targetAmountArs) * 100, 100) : 0
    }))
  })

  ipcMain.handle(
    IPC_CHANNELS.CREATE_SAVINGS_GOAL,
    async (_event, input: CreateSavingsGoalInput): Promise<void> => {
      const user = await prisma.user.findFirst()
      if (!user) throw new Error('No hay usuario creado')

      await prisma.savingsGoal.create({
        data: {
          name: input.name,
          targetAmountArs: Math.round(input.targetAmountArs * 100),
          currentAmountArs: 0,
          targetDate: input.targetDate ? new Date(input.targetDate) : null,
          userId: user.id
        }
      })
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.ADD_SAVINGS_FUNDS,
    async (_event, input: AddSavingsFundsInput): Promise<void> => {
      await prisma.savingsGoal.update({
        where: { id: input.id },
        data: { currentAmountArs: { increment: Math.round(input.amountArs * 100) } }
      })
    }
  )

  ipcMain.handle(IPC_CHANNELS.DELETE_SAVINGS_GOAL, async (_event, id: string): Promise<void> => {
    await prisma.savingsGoal.delete({ where: { id } })
  })

  ipcMain.handle(IPC_CHANNELS.GET_BUDGETS, async (): Promise<BudgetListItem[]> => {
    const user = await prisma.user.findFirst()
    if (!user) return []

    const now = new Date()
    const month = now.getMonth() + 1
    const year = now.getFullYear()

    const budgets = await prisma.budget.findMany({
      where: { userId: user.id, month, year },
      include: { category: true }
    })

    const results: BudgetListItem[] = []

    for (const b of budgets) {
      const spentAgg = await prisma.transaction.aggregate({
        where: {
          userId: user.id,
          categoryId: b.categoryId,
          type: 'EXPENSE',
          date: {
            gte: new Date(year, month - 1, 1),
            lt: new Date(year, month, 1)
          }
        },
        _sum: { amountArs: true }
      })

      const spentArs = (spentAgg._sum.amountArs ?? 0) / 100
      const amountArs = b.amountArs / 100

      results.push({
        id: b.id,
        categoryId: b.categoryId,
        categoryName: b.category.name,
        amountArs,
        month: b.month,
        year: b.year,
        spentArs,
        remainingArs: amountArs - spentArs,
        percentUsed: amountArs > 0 ? Math.min((spentArs / amountArs) * 100, 999) : 0
      })
    }

    return results
  })

  ipcMain.handle(
    IPC_CHANNELS.CREATE_BUDGET,
    async (_event, input: CreateBudgetInput): Promise<void> => {
      const user = await prisma.user.findFirst()
      if (!user) throw new Error('No hay usuario creado')

      await prisma.budget.create({
        data: {
          categoryId: input.categoryId,
          amountArs: Math.round(input.amountArs * 100),
          month: input.month,
          year: input.year,
          userId: user.id
        }
      })
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.UPDATE_BUDGET,
    async (_event, input: UpdateBudgetInput): Promise<void> => {
      await prisma.budget.update({
        where: { id: input.id },
        data: { amountArs: Math.round(input.amountArs * 100) }
      })
    }
  )

  ipcMain.handle(IPC_CHANNELS.DELETE_BUDGET, async (_event, id: string): Promise<void> => {
    await prisma.budget.delete({ where: { id } })
  })

  ipcMain.handle(IPC_CHANNELS.GET_DASHBOARD_SUMMARY, async (): Promise<DashboardSummary> => {
    const user = await prisma.user.findFirst()

    if (!user) {
      return {
        balanceArs: 0,
        totalIncomeArs: 0,
        totalExpenseArs: 0,
        recentTransactions: [],
        expensesByCategory: []
      }
    }

    const [incomeAgg, expenseAgg, recentTransactions, expensesByCategory] = await Promise.all([
      prisma.transaction.aggregate({
        where: { userId: user.id, type: 'INCOME' },
        _sum: { amountArs: true }
      }),
      prisma.transaction.aggregate({
        where: { userId: user.id, type: 'EXPENSE' },
        _sum: { amountArs: true }
      }),
      prisma.transaction.findMany({
        where: { userId: user.id },
        orderBy: { date: 'desc' },
        take: 5,
        include: { category: true }
      }),
      prisma.transaction.groupBy({
        by: ['categoryId'],
        where: { userId: user.id, type: 'EXPENSE' },
        _sum: { amountArs: true }
      })
    ])

    const categoryIds = expensesByCategory.map((e) => e.categoryId)

    const categories = await prisma.category.findMany({
      where: { id: { in: categoryIds } }
    })

    const totalIncomeArs = (incomeAgg._sum.amountArs ?? 0) / 100
    const totalExpenseArs = (expenseAgg._sum.amountArs ?? 0) / 100

    return {
      balanceArs: totalIncomeArs - totalExpenseArs,
      totalIncomeArs,
      totalExpenseArs,
      recentTransactions: recentTransactions.map((t) => ({
        id: t.id,
        type: t.type,
        amountArs: t.amountArs / 100,
        date: t.date.toISOString(),
        description: t.description,
        categoryName: t.category.name
      })),
      expensesByCategory: expensesByCategory.map((e) => ({
        categoryName: categories.find((c) => c.id === e.categoryId)?.name ?? 'Sin categoría',
        amountArs: (e._sum.amountArs ?? 0) / 100
      }))
    }
  })

  ipcMain.handle(IPC_CHANNELS.GET_PAYMENT_METHODS, async () => {
    return prisma.paymentMethod.findMany()
  })

  ipcMain.handle(IPC_CHANNELS.GET_INCOME_SOURCES, async () => {
    return prisma.incomeSource.findMany()
  })

  ipcMain.handle(IPC_CHANNELS.GET_TRANSACTIONS, async (): Promise<TransactionListItem[]> => {
    const user = await prisma.user.findFirst()
    if (!user) return []

    const transactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      orderBy: { date: 'desc' },
      include: {
        category: true,
        paymentMethod: true,
        incomeSource: true
      }
    })

    return transactions.map((t) => ({
      id: t.id,
      type: t.type,
      amountArs: t.amountArs / 100,
      date: t.date.toISOString(),
      description: t.description,
      categoryId: t.categoryId,
      categoryName: t.category.name,
      paymentMethodId: t.paymentMethodId,
      paymentMethodName: t.paymentMethod?.name ?? null,
      incomeSourceId: t.incomeSourceId,
      incomeSourceName: t.incomeSource?.name ?? null
    }))
  })

  ipcMain.handle(
    IPC_CHANNELS.CREATE_TRANSACTION,
    async (_event, input: CreateTransactionInput): Promise<void> => {
      const user = await prisma.user.findFirst()
      if (!user) throw new Error('No hay usuario creado')

      await prisma.transaction.create({
        data: {
          type: input.type,
          amountArs: Math.round(input.amountArs * 100),
          date: new Date(input.date),
          description: input.description || null,
          categoryId: input.categoryId,
          paymentMethodId: input.paymentMethodId || null,
          incomeSourceId: input.incomeSourceId || null,
          userId: user.id
        }
      })
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.UPDATE_TRANSACTION,
    async (_event, input: UpdateTransactionInput): Promise<void> => {
      await prisma.transaction.update({
        where: { id: input.id },
        data: {
          type: input.type,
          amountArs: Math.round(input.amountArs * 100),
          date: new Date(input.date),
          description: input.description || null,
          categoryId: input.categoryId,
          paymentMethodId: input.paymentMethodId || null,
          incomeSourceId: input.incomeSourceId || null
        }
      })
    }
  )

  ipcMain.handle(IPC_CHANNELS.DELETE_TRANSACTION, async (_event, id: string): Promise<void> => {
    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: {
        balanceLoad: true,
        sale: true,
        rappiWithdrawal: true
      }
    })

    if (!transaction) return

    await prisma.$transaction(async (tx) => {
      if (transaction.balanceLoad) {
        await tx.solydBalance.update({
          where: { userId: transaction.userId },
          data: {
            currentUsdMicro: {
              decrement: transaction.balanceLoad.amountUsdMicro
            }
          }
        })

        await tx.balanceLoad.delete({
          where: { id: transaction.balanceLoad.id }
        })
      }

      if (transaction.sale) {
        await tx.solydBalance.update({
          where: { userId: transaction.userId },
          data: {
            currentUsdMicro: {
              increment: transaction.sale.costUsdMicro
            }
          }
        })

        await tx.sale.delete({
          where: { id: transaction.sale.id }
        })
      }

      if (transaction.rappiWithdrawal) {
        await tx.rappiWithdrawal.delete({
          where: { id: transaction.rappiWithdrawal.id }
        })
      }

      await tx.transaction.delete({
        where: { id }
      })
    })
  })

  ipcMain.handle(IPC_CHANNELS.GET_SOLYD_SUMMARY, async (): Promise<SolydSummary> => {
    const user = await prisma.user.findFirst()

    if (!user) {
      return {
        currentUsdMicro: 0,
        balanceLoads: [],
        sales: []
      }
    }

    const [solydBalance, balanceLoads, sales] = await Promise.all([
      prisma.solydBalance.findUnique({
        where: { userId: user.id }
      }),
      prisma.balanceLoad.findMany({
        where: { userId: user.id },
        orderBy: { date: 'desc' }
      }),
      prisma.sale.findMany({
        where: { userId: user.id },
        orderBy: { date: 'desc' }
      })
    ])

    return {
      currentUsdMicro: solydBalance?.currentUsdMicro ?? 0,
      balanceLoads: balanceLoads.map((b) => ({
        id: b.id,
        amountArs: b.amountArs / 100,
        amountUsdMicro: b.amountUsdMicro,
        date: b.date.toISOString()
      })),
      sales: sales.map((s) => ({
        id: s.id,
        serviceType: s.serviceType,
        platform: s.platform,
        quantity: s.quantity,
        costUsdMicro: s.costUsdMicro,
        profitArs: s.profitArs / 100,
        date: s.date.toISOString()
      }))
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.CREATE_BALANCE_LOAD,
    async (_event, input: CreateBalanceLoadInput): Promise<void> => {
      const user = await prisma.user.findFirst()
      if (!user) throw new Error('No hay usuario creado')

      const amountUsdMicro = Math.round(input.amountUsd * 1_000_000)
      const amountArsCents = Math.round(input.amountArs * 100)

      await prisma.$transaction(async (tx) => {
        const transaction = await tx.transaction.create({
          data: {
            type: 'EXPENSE',
            amountArs: amountArsCents,
            date: new Date(input.date),
            description: `Carga de saldo Solyd (${input.amountUsd} USD)`,
            categoryId: input.categoryId,
            userId: user.id
          }
        })

        await tx.balanceLoad.create({
          data: {
            amountArs: amountArsCents,
            amountUsdMicro,
            date: new Date(input.date),
            transactionId: transaction.id,
            userId: user.id
          }
        })

        await tx.solydBalance.upsert({
          where: { userId: user.id },
          update: {
            currentUsdMicro: {
              increment: amountUsdMicro
            }
          },
          create: {
            userId: user.id,
            currentUsdMicro: amountUsdMicro
          }
        })
      })
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.CREATE_SALE,
    async (_event, input: CreateSaleInput): Promise<void> => {
      const user = await prisma.user.findFirst()
      if (!user) throw new Error('No hay usuario creado')

      const costUsdMicro = Math.round(input.costUsd * 1_000_000)
      const profitArsCents = Math.round(input.profitArs * 100)

      await prisma.$transaction(async (tx) => {
        const transaction = await tx.transaction.create({
          data: {
            type: 'INCOME',
            amountArs: profitArsCents,
            date: new Date(input.date),
            description: `Venta ${input.quantity} ${input.serviceType} (${input.platform})`,
            categoryId: input.categoryId,
            userId: user.id
          }
        })

        await tx.sale.create({
          data: {
            serviceType: input.serviceType,
            platform: input.platform,
            quantity: input.quantity,
            costUsdMicro,
            profitArs: profitArsCents,
            date: new Date(input.date),
            transactionId: transaction.id,
            userId: user.id
          }
        })

        await tx.solydBalance.update({
          where: { userId: user.id },
          data: {
            currentUsdMicro: {
              decrement: costUsdMicro
            }
          }
        })
      })
    }
  )

  ipcMain.handle(IPC_CHANNELS.GET_RAPPI_SHIFTS, async (): Promise<RappiSummary> => {
    const user = await prisma.user.findFirst()

    if (!user) {
      return {
        totalEarningsArs: 0,
        totalOrders: 0,
        totalHours: 0,
        totalDistanceKm: 0,
        avgEarningsPerHour: 0,
        avgEarningsPerOrder: 0,
        walletBalanceArs: 0,
        shifts: []
      }
    }

    const [shifts, withdrawals] = await Promise.all([
      prisma.rappiShift.findMany({
        where: { userId: user.id },
        orderBy: { date: 'desc' }
      }),
      prisma.rappiWithdrawal.findMany({
        where: { userId: user.id }
      })
    ])

    const totalEarningsArs = shifts.reduce((acc, s) => acc + s.earningsArs, 0) / 100
    const totalOrders = shifts.reduce((acc, s) => acc + s.orders, 0)
    const totalHours = shifts.reduce((acc, s) => acc + s.hoursWorked, 0)
    const totalDistanceKm = shifts.reduce((acc, s) => acc + s.distanceKm, 0)
    const totalCashCollectedArs =
      shifts.reduce((acc, s) => acc + (s.cashCollectedArs ?? 0), 0) / 100
    const totalWithdrawnArs = withdrawals.reduce((acc, w) => acc + w.amountArs, 0) / 100

    const walletBalanceArs = totalEarningsArs - totalCashCollectedArs - totalWithdrawnArs

    return {
      totalEarningsArs,
      totalOrders,
      totalHours,
      totalDistanceKm,
      avgEarningsPerHour: totalHours > 0 ? totalEarningsArs / totalHours : 0,
      avgEarningsPerOrder: totalOrders > 0 ? totalEarningsArs / totalOrders : 0,
      walletBalanceArs,
      shifts: shifts.map((s) => ({
        id: s.id,
        date: s.date.toISOString(),
        earningsArs: s.earningsArs / 100,
        orders: s.orders,
        hoursWorked: s.hoursWorked,
        distanceKm: s.distanceKm,
        cashCollectedArs: s.cashCollectedArs != null ? s.cashCollectedArs / 100 : null
      }))
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.CREATE_RAPPI_SHIFT,
    async (_event, input: CreateRappiShiftInput): Promise<void> => {
      const user = await prisma.user.findFirst()
      if (!user) throw new Error('No hay usuario creado')

      await prisma.rappiShift.create({
        data: {
          date: new Date(input.date),
          earningsArs: Math.round(input.earningsArs * 100),
          orders: input.orders,
          hoursWorked: input.hoursWorked,
          distanceKm: input.distanceKm,
          cashCollectedArs:
            input.cashCollectedArs != null ? Math.round(input.cashCollectedArs * 100) : null,
          userId: user.id
        }
      })
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.UPDATE_RAPPI_SHIFT,
    async (_event, input: UpdateRappiShiftInput): Promise<void> => {
      await prisma.rappiShift.update({
        where: { id: input.id },
        data: {
          date: new Date(input.date),
          earningsArs: Math.round(input.earningsArs * 100),
          orders: input.orders,
          hoursWorked: input.hoursWorked,
          distanceKm: input.distanceKm,
          cashCollectedArs:
            input.cashCollectedArs != null ? Math.round(input.cashCollectedArs * 100) : null
        }
      })
    }
  )

  ipcMain.handle(IPC_CHANNELS.DELETE_RAPPI_SHIFT, async (_event, id: string): Promise<void> => {
    await prisma.rappiShift.delete({
      where: { id }
    })
  })

  ipcMain.handle(
    IPC_CHANNELS.CREATE_RAPPI_WITHDRAWAL,
    async (_event, input: CreateRappiWithdrawalInput): Promise<void> => {
      const user = await prisma.user.findFirst()
      if (!user) throw new Error('No hay usuario creado')

      const amountArsCents = Math.round(input.amountArs * 100)

      await prisma.$transaction(async (tx) => {
        const transaction = await tx.transaction.create({
          data: {
            type: 'INCOME',
            amountArs: amountArsCents,
            date: new Date(input.date),
            description: 'Cobro billetera Rappi',
            categoryId: input.categoryId,
            userId: user.id
          }
        })

        await tx.rappiWithdrawal.create({
          data: {
            amountArs: amountArsCents,
            date: new Date(input.date),
            transactionId: transaction.id,
            userId: user.id
          }
        })
      })
    }
  )

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
