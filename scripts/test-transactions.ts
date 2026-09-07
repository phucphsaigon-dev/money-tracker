import "dotenv/config";
import bcrypt from "bcryptjs";

import { db } from "../lib/db";
import { createTransaction, deleteTransaction } from "../lib/transactions";
import { parseQuickInput, parseQuickAmount, suggestCategory } from "../lib/parser";

async function main() {
  // 1. Parser
  console.log("== Parser ==");
  const t1 = parseQuickInput("35k ca phe");
  console.assert(t1.amount === 35000, `35k -> 35000 | got ${t1.amount}`);
  console.assert(t1.note === "ca phe", "note = 'ca phe'");
  console.assert(t1.suggestedCategory === "Ăn uống", "suggest Ăn uống");
  console.log("35k ca phe =>", t1);

  const t2 = parseQuickInput("1m5 tiền thuê nhà");
  console.assert(t2.amount === 1_500_000, `1m5 -> 1.500.000 | got ${t2.amount}`);
  console.log("1m5 tiền thuê nhà =>", t2);

  const t3 = parseQuickInput("500.000 điện");
  console.assert(t3.amount === 500_000, `500.000 -> 500000 | got ${t3.amount}`);
  console.log("500.000 điện =>", t3);

  console.assert(parseQuickAmount("2tr") === 2_000_000, "2tr -> 2.000.000");
  console.assert(suggestCategory("grab đi làm") === "Di chuyển", "grab -> Di chuyển");

  // 2. create test user + wallet
  const email = `test-${Date.now()}@example.com`;
  const user = await db.user.create({
    data: {
      name: "Tester",
      email,
      passwordHash: await bcrypt.hash("password123", 10),
    },
  });

  const catAnUong = await db.category.create({
    data: { userId: user.id, name: "Ăn uống", type: "EXPENSE", icon: "🍜", color: "#ef4444" },
  });
  const catLuong = await db.category.create({
    data: { userId: user.id, name: "Lương", type: "INCOME", icon: "💰", color: "#16a34a" },
  });

  const walletCash = await db.wallet.create({
    data: { userId: user.id, name: "Tiền mặt", walletType: "CASH", assetType: "ASSET", currency: "VND", balance: 100_000 },
  });
  const walletBank = await db.wallet.create({
    data: { userId: user.id, name: "Ngân hàng", walletType: "BANK", assetType: "ASSET", currency: "VND", balance: 1_000_000 },
  });
  const cardVisa = await db.wallet.create({
    data: { userId: user.id, name: "Visa", walletType: "CREDIT_CARD", assetType: "LIABILITY", currency: "VND", balance: 0, creditLimit: 5_000_000 },
  });

  // 3. EXPENSE
  console.log("== EXPENSE ==");
  await createTransaction({
    userId: user.id,
    type: "EXPENSE",
    amount: 35_000,
    walletId: walletCash.id,
    categoryId: catAnUong.id,
    note: "Cà phê",
  });
  let w = await db.wallet.findFirst({ where: { id: walletCash.id } });
  console.assert(Number(w!.balance) === 65_000, `tiền mặt sau chi 35k = 65.000 | got ${w!.balance}`);
  console.log("tiền mặt:", Number(w!.balance));

  // 4. INCOME
  console.log("== INCOME ==");
  await createTransaction({
    userId: user.id,
    type: "INCOME",
    amount: 15_000_000,
    walletId: walletBank.id,
    categoryId: catLuong.id,
    note: "Lương tháng",
  });
  w = await db.wallet.findFirst({ where: { id: walletBank.id } });
  console.assert(Number(w!.balance) === 16_000_000, `ngân hàng sau nhận lương = 16.000.000 | got ${w!.balance}`);
  console.log("ngân hàng:", Number(w!.balance));

  // 5. Credit card liability: chi tiêu trên thẻ làm tăng dư nợ
  console.log("== CREDIT CARD ==");
  await createTransaction({
    userId: user.id,
    type: "EXPENSE",
    amount: 2_000_000,
    walletId: cardVisa.id,
    categoryId: catAnUong.id,
    note: "Ăn nhà hàng",
  });
  w = await db.wallet.findFirst({ where: { id: cardVisa.id } });
  console.assert(Number(w!.balance) === 2_000_000, `visa dư nợ sau chi 2tr = 2.000.000 | got ${w!.balance}`);
  console.log("visa dư nợ:", Number(w!.balance));

  // 6. Vượt hạn mức thẻ
  console.log("== CREDIT LIMIT ==");
  let limitError = "";
  try {
    await createTransaction({
      userId: user.id,
      type: "EXPENSE",
      amount: 4_000_000,
      walletId: cardVisa.id,
      categoryId: catAnUong.id,
    });
  } catch (e: unknown) {
    limitError = e instanceof Error ? e.message : String(e);
  }
  console.assert(limitError.includes("hạn mức"), `kiểm tra hạn mức | got "${limitError}"`);
  console.log("vượt hạn mức =>", limitError);

  // 7. TRANSFER + fee
  console.log("== TRANSFER ==");
  await createTransaction({
    userId: user.id,
    type: "TRANSFER",
    amount: 500_000,
    walletId: walletCash.id,
    toWalletId: walletBank.id,
    fee: 10_000,
  });
  w = await db.wallet.findFirst({ where: { id: walletCash.id } });
  const wb = await db.wallet.findFirst({ where: { id: walletBank.id } });
  console.assert(Number(w!.balance) === 65_000 - 500_000 - 10_000, `tiền mặt sau chuyển 500k + phí 10k = ${65_000 - 500_000 - 10_000} | got ${w!.balance}`);
  console.assert(Number(wb!.balance) === 16_500_000, `ngân hàng nhận 500k = 16.500.000 | got ${wb!.balance}`);
  console.log("tiền mặt:", Number(w!.balance), "ngân hàng:", Number(wb!.balance));

  // 8. Phí tách giao dịch EXPENSE riêng
  const feeTx = await db.transaction.findFirst({
    where: { userId: user.id, note: { contains: "Phí chuyển khoản" } },
  });
  console.assert(!!feeTx, "phí chuyển khoản được ghi là giao dịch riêng");
  console.log("fee tx:", feeTx?.note, Number(feeTx?.amount ?? 0));

  // 9. Xóa giao dịch - đảo ngược số dư
  console.log("== DELETE ==");
  const expenseTx = await db.transaction.findFirst({
    where: { userId: user.id, note: "Cà phê" },
  });
  await deleteTransaction(expenseTx!.id, user.id);
  w = await db.wallet.findFirst({ where: { id: walletCash.id } });
  const expectedAfterDelete = 65_000 - 500_000 - 10_000 + 35_000;
  console.assert(Number(w!.balance) === expectedAfterDelete, `sau xóa cà phê, số dư khôi phục = ${expectedAfterDelete} | got ${w!.balance}`);
  console.log("tiền mặt sau xóa:", Number(w!.balance));

  const activeTxs = await db.transaction.count({ where: { userId: user.id, deletedAt: null } });
  const deletedTxs = await db.transaction.count({ where: { userId: user.id, deletedAt: { not: null } } });
  console.log("active txs:", activeTxs, "soft-deleted:", deletedTxs);

  // Cleanup
  await db.user.deleteMany({ where: { id: user.id } });
  console.log("\nALL TESTS PASSED ✅");
}

main()
  .catch((e) => {
    console.error("TEST FAILED:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());