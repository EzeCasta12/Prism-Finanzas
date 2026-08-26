-- CreateTable
CREATE TABLE "RappiWithdrawal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "amountArs" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "transactionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RappiWithdrawal_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "RappiWithdrawal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "RappiWithdrawal_transactionId_key" ON "RappiWithdrawal"("transactionId");
