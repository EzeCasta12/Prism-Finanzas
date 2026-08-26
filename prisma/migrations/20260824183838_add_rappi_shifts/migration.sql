-- CreateTable
CREATE TABLE "RappiShift" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "earningsArs" INTEGER NOT NULL,
    "orders" INTEGER NOT NULL,
    "hoursWorked" REAL NOT NULL,
    "cashCollectedArs" INTEGER,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RappiShift_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "RappiShift_userId_date_idx" ON "RappiShift"("userId", "date");
