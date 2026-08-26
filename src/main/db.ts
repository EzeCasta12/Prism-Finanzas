import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'fs'
import { join } from 'path'
import Database from 'better-sqlite3'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from '../generated/prisma/client'

function resolveDbPath(): string {
  if (!app.isPackaged) {
    // En desarrollo seguimos usando el dev.db de la raíz del proyecto, como siempre
    return './dev.db'
  }
  const userDataDir = app.getPath('userData')
  if (!existsSync(userDataDir)) {
    mkdirSync(userDataDir, { recursive: true })
  }
  return join(userDataDir, 'dev.db')
}

export const dbPath = resolveDbPath()

function runMigrationsIfNeeded(): void {
  if (!app.isPackaged) return // en desarrollo usamos `npx prisma migrate dev`

  const migrationsDir = join(process.resourcesPath, 'prisma', 'migrations')
  if (!existsSync(migrationsDir)) return

  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.exec('CREATE TABLE IF NOT EXISTS _app_migrations (name TEXT PRIMARY KEY, appliedAt TEXT)')

  const appliedRows = db.prepare('SELECT name FROM _app_migrations').all() as { name: string }[]
  const applied = new Set(appliedRows.map((r) => r.name))

  const folders = readdirSync(migrationsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()

  for (const folder of folders) {
    if (applied.has(folder)) continue
    const sqlPath = join(migrationsDir, folder, 'migration.sql')
    if (!existsSync(sqlPath)) continue
    const sql = readFileSync(sqlPath, 'utf-8')
    db.exec(sql)
    db.prepare('INSERT INTO _app_migrations (name, appliedAt) VALUES (?, ?)').run(
      folder,
      new Date().toISOString()
    )
  }

  db.close()
}

runMigrationsIfNeeded()

const adapter = new PrismaBetterSqlite3({
  url: `file:${dbPath}`
})

export const prisma = new PrismaClient({ adapter })

export async function ensureSeedData(): Promise<void> {
  const existingUser = await prisma.user.findFirst()
  if (existingUser) return

  const user = await prisma.user.create({
    data: { name: 'Bruno', email: 'bruno@local' }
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

  const incomeCategories = ['Sueldo', 'Ventas Solyd', 'Trabajos independientes', 'Otros ingresos']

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
    await prisma.category.create({ data: { name, type: 'EXPENSE', userId: user.id } })
  }
  for (const name of incomeCategories) {
    await prisma.category.create({ data: { name, type: 'INCOME', userId: user.id } })
  }
  for (const name of incomeSources) {
    await prisma.incomeSource.create({ data: { name, userId: user.id } })
  }
  for (const name of paymentMethods) {
    await prisma.paymentMethod.create({ data: { name, userId: user.id } })
  }

  await prisma.solydBalance.create({ data: { userId: user.id, currentUsdMicro: 0 } })
}