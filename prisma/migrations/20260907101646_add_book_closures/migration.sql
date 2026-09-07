-- CreateTable
CREATE TABLE "book_closures" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "totalIncome" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "totalExpense" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "closedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_closures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "book_closure_snapshots" (
    "id" TEXT NOT NULL,
    "closureId" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "openingBalance" DECIMAL(15,2) NOT NULL,
    "closingBalance" DECIMAL(15,2) NOT NULL,

    CONSTRAINT "book_closure_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "book_closures_userId_year_idx" ON "book_closures"("userId", "year");

-- CreateIndex
CREATE UNIQUE INDEX "book_closures_userId_year_month_key" ON "book_closures"("userId", "year", "month");

-- CreateIndex
CREATE UNIQUE INDEX "book_closure_snapshots_closureId_walletId_key" ON "book_closure_snapshots"("closureId", "walletId");

-- AddForeignKey
ALTER TABLE "book_closures" ADD CONSTRAINT "book_closures_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_closure_snapshots" ADD CONSTRAINT "book_closure_snapshots_closureId_fkey" FOREIGN KEY ("closureId") REFERENCES "book_closures"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_closure_snapshots" ADD CONSTRAINT "book_closure_snapshots_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
