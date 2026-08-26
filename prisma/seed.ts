import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from '../src/generated/prisma/client'

const adapter = new PrismaBetterSqlite3({ url: 'file:./dev.db' })
const prisma = new PrismaClient({ adapter })

async function main(): Promise<void> {
  const user = await prisma.user.upsert({
    where: { email: 'bruno@local' },
    update: {},
    create: { name: 'Bruno', email: 'bruno@local' }
  })

  const expenseCategories = [
    'Comida',
    'Combustible',
    'Transporte',
    'Compras',
    'Suscripciones',
    'Tecnología',
    'Moto',
    'Bicicleta',
    'Entretenimiento',
    'Carga de saldo Solyd',
    'Publicidad Meta',
    'Otros'
  ]

  const incomeSources = [
    'Rappi',
    'Prisma Social',
    'Trabajos independientes',
    'Ventas Solyd',
    'Otros ingresos'
  ]

  const paymentMethods = [
    'Efectivo',
    'Transferencia',
    'Tarjeta de débito',
    'Tarjeta de crédito',
    'Mercado Pago'
  ]

  for (const name of expenseCategories) {
    await prisma.category.upsert({
      where: { userId_name_type: { userId: user.id, name, type: 'EXPENSE' } },
      update: {},
      create: { name, type: 'EXPENSE', userId: user.id }
    })
  }

  const incomeCategories = ['Sueldo', 'Ventas Solyd', 'Trabajos independientes', 'Otros ingresos']

  for (const name of incomeCategories) {
    await prisma.category.upsert({
      where: { userId_name_type: { userId: user.id, name, type: 'INCOME' } },
      update: {},
      create: { name, type: 'INCOME', userId: user.id }
    })
  }

  for (const name of incomeSources) {
    await prisma.incomeSource.upsert({
      where: { userId_name: { userId: user.id, name } },
      update: {},
      create: { name, userId: user.id }
    })
  }

  for (const name of paymentMethods) {
    await prisma.paymentMethod.upsert({
      where: { userId_name: { userId: user.id, name } },
      update: {},
      create: { name, userId: user.id }
    })
  }

  await prisma.solydBalance.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, currentUsdMicro: 0 }
  })

  console.log('Seed completo. Usuario:', user.email)
  await prisma.$disconnect()
}

main().catch(async (e) => {
  console.error('Error en seed:', e)
  await prisma.$disconnect()
  process.exit(1)
})
