/*
  Warnings:

  - Added the required column `distanceKm` to the `RappiShift` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_RappiShift" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "earningsArs" INTEGER NOT NULL,
    "orders" INTEGER NOT NULL,
    "distanceKm" REAL NOT NULL,
    "hoursWorked" REAL NOT NULL,
    "cashCollectedArs" INTEGER,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RappiShift_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_RappiShift" ("cashCollectedArs", "createdAt", "date", "earningsArs", "hoursWorked", "id", "orders", "updatedAt", "userId") SELECT "cashCollectedArs", "createdAt", "date", "earningsArs", "hoursWorked", "id", "orders", "updatedAt", "userId" FROM "RappiShift";
DROP TABLE "RappiShift";
ALTER TABLE "new_RappiShift" RENAME TO "RappiShift";
CREATE INDEX "RappiShift_userId_date_idx" ON "RappiShift"("userId", "date");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
