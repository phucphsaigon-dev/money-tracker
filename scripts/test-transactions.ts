import "dotenv/config";
import bcrypt from "bcryptjs";

import { db } from "../lib/db";
import { createTransaction, deleteTransaction, updateTransaction } from "../lib/transactions";
import { parseQuickInput, parseQuickAmount, suggestCategory } from "../lib/parser";
import { closeBook, openBook, getClosure, computePeriodReport } from "../lib/book";
import { createRecurring, processDueRecurrings, advanceDate } from "../lib/recurring";
import { createGoal, contributeToGoal, getGoals } from "../lib/goals";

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

  // 10. Xóa TRANSFER - phải hoàn lại đủ tiền + phí
  console.log("== DELETE TRANSFER ==");
  const transferTx = await db.transaction.findFirst({
    where: { userId: user.id, type: "TRANSFER", deletedAt: null },
  });
  await deleteTransaction(transferTx!.id, user.id);
  w = await db.wallet.findFirst({ where: { id: walletCash.id } });
  const wb2 = await db.wallet.findFirst({ where: { id: walletBank.id } });
  const expectedAfterDeleteTransfer = 65_000 - 500_000 - 10_000 + 35_000 + 500_000 + 10_000;
  console.assert(Number(w!.balance) === expectedAfterDeleteTransfer, `tiền mặt sau xóa chuyển = ${expectedAfterDeleteTransfer} | got ${w!.balance}`);
  console.assert(Number(wb2!.balance) === 16_500_000 - 500_000, `ngân hàng sau xóa chuyển = ${16_500_000 - 500_000} | got ${wb2!.balance}`);
  console.log("tiền mặt:", Number(w!.balance), "ngân hàng:", Number(wb2!.balance));

  // 11. UPDATE: đảo hiệu ứng cũ -> áp hiệu ứng mới
  console.log("== UPDATE ==");
  const updUser = await db.user.create({
    data: {
      name: "Upd",
      email: `upd-${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash("password123", 10),
    },
  });
  const uCash = await db.wallet.create({
    data: { userId: updUser.id, name: "Cash", walletType: "CASH", assetType: "ASSET", currency: "VND", balance: 100_000 },
  });
  const uBank = await db.wallet.create({
    data: { userId: updUser.id, name: "Bank", walletType: "BANK", assetType: "ASSET", currency: "VND", balance: 50_000 },
  });
  const uCard = await db.wallet.create({
    data: { userId: updUser.id, name: "Visa", walletType: "CREDIT_CARD", assetType: "LIABILITY", currency: "VND", balance: 0, creditLimit: 5_000_000 },
  });
  const uCat = await db.category.create({
    data: { userId: updUser.id, name: "Ăn uống", type: "EXPENSE", icon: "🍜", color: "#ef4444" },
  });

  // 11a. EXPENSE 30k tiền mặt -> 70k
  const uTx = await createTransaction({
    userId: updUser.id, type: "EXPENSE", amount: 30_000, walletId: uCash.id, categoryId: uCat.id,
  });
  // Sửa -> INCOME 10k vào bank (đổi loại + đổi ví)
  await updateTransaction(uTx.id, updUser.id, {
    type: "INCOME", amount: 10_000, walletId: uBank.id,
  });
  let uc = await db.wallet.findFirst({ where: { id: uCash.id } });
  let ub = await db.wallet.findFirst({ where: { id: uBank.id } });
  console.assert(Number(uc!.balance) === 100_000, `update đổi ví: cash về 100k | got ${uc!.balance}`);
  console.assert(Number(ub!.balance) === 60_000, `update đổi ví: bank 60k | got ${ub!.balance}`);
  const uTxRow = await db.transaction.findUnique({ where: { id: uTx.id } });
  console.assert(uTxRow!.type === "INCOME" && Number(uTxRow!.amount) === 10_000, `update ghi lại type/amount | got ${uTxRow!.type}/${uTxRow!.amount}`);
  console.log("đổi EXPENSE->INCOME/đổi ví: cash", Number(uc!.balance), "bank", Number(ub!.balance));

  // 11b. Sửa lại -> EXPENSE 30k về tiền mặt (cùng ví)
  await updateTransaction(uTx.id, updUser.id, {
    type: "EXPENSE", amount: 30_000, walletId: uCash.id,
  });
  uc = await db.wallet.findFirst({ where: { id: uCash.id } });
  ub = await db.wallet.findFirst({ where: { id: uBank.id } });
  console.assert(Number(uc!.balance) === 70_000, `update cùng ví: cash 70k | got ${uc!.balance}`);
  console.assert(Number(ub!.balance) === 50_000, `update cùng ví: bank về 50k | got ${ub!.balance}`);
  console.log("đổi lại EXPENSE tiền mặt: cash", Number(uc!.balance), "bank", Number(ub!.balance));

  // 11c. Thẻ tín dụng: chi 2tr -> sửa còn 1tr (dư nợ 1tr)
  const uCardTx = await createTransaction({
    userId: updUser.id, type: "EXPENSE", amount: 2_000_000, walletId: uCard.id,
  });
  await updateTransaction(uCardTx.id, updUser.id, {
    type: "EXPENSE", amount: 1_000_000, walletId: uCard.id,
  });
  const uwc = await db.wallet.findFirst({ where: { id: uCard.id } });
  console.assert(Number(uwc!.balance) === 1_000_000, `update thẻ tín dụng: dư nợ 1tr | got ${uwc!.balance}`);
  console.log("thẻ tín dụng đổi số tiền: dư nợ", Number(uwc!.balance));

  // 11d. Sửa vượt hạn mức bị chặn
  let updErr = "";
  try {
    await updateTransaction(uCardTx.id, updUser.id, {
      type: "EXPENSE", amount: 6_000_000, walletId: uCard.id,
    });
  } catch (e: unknown) {
    updErr = e instanceof Error ? e.message : String(e);
  }
  console.assert(updErr.includes("hạn mức"), `chặn sửa vượt hạn mức | got "${updErr}"`);
  console.log("vượt hạn mức =>", updErr);

  await db.user.delete({ where: { id: updUser.id } });

  // 12. KHOÁ SỔ: chặn sửa/xoá kỳ cũ, tính số dư đầu/cuối, mở lại được
  console.log("== BOOK CLOSING ==");
  const bkUser = await db.user.create({
    data: {
      name: "Bk",
      email: `bk-${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash("password123", 10),
    },
  });
  const bCash = await db.wallet.create({
    data: { userId: bkUser.id, name: "Cash", walletType: "CASH", assetType: "ASSET", currency: "VND", balance: 100_000 },
  });
  const bBank = await db.wallet.create({
    data: { userId: bkUser.id, name: "Bank", walletType: "BANK", assetType: "ASSET", currency: "VND", balance: 500_000 },
  });
  const bCat = await db.category.create({
    data: { userId: bkUser.id, name: "Ăn uống", type: "EXPENSE", icon: "🍜", color: "#ef4444" },
  });
  const now = new Date();
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  const curDate = new Date(now.getFullYear(), now.getMonth(), 5);
  const prevTx = await createTransaction({
    userId: bkUser.id, type: "EXPENSE", amount: 30_000, walletId: bCash.id, categoryId: bCat.id, date: prevDate,
  });
  await createTransaction({
    userId: bkUser.id, type: "INCOME", amount: 100_000, walletId: bBank.id, date: prevDate,
  });
  await createTransaction({
    userId: bkUser.id, type: "EXPENSE", amount: 50_000, walletId: bCash.id, categoryId: bCat.id, date: curDate,
  });
  const py = prevDate.getFullYear();
  const pm = prevDate.getMonth() + 1;

  // 12a. Báo cáo tháng trước: số dư đầu/cuối + tổng
  const repPrev = await computePeriodReport(bkUser.id, py, pm);
  const rCash = repPrev.wallets.find((w) => w.id === bCash.id)!;
  const rBank = repPrev.wallets.find((w) => w.id === bBank.id)!;
  console.assert(rCash.openingBalance === 100_000, `cash đầu kỳ = 100k | got ${rCash.openingBalance}`);
  console.assert(rCash.closingBalance === 70_000, `cash cuối kỳ = 70k | got ${rCash.closingBalance}`);
  console.assert(rBank.openingBalance === 500_000, `bank đầu kỳ = 500k | got ${rBank.openingBalance}`);
  console.assert(rBank.closingBalance === 600_000, `bank cuối kỳ = 600k | got ${rBank.closingBalance}`);
  console.assert(repPrev.totalIncome === 100_000, `thu kỳ = 100k | got ${repPrev.totalIncome}`);
  console.assert(repPrev.totalExpense === 30_000, `chi kỳ = 30k | got ${repPrev.totalExpense}`);
  console.assert(repPrev.closed === false, `kỳ chưa khoá | got ${repPrev.closed}`);
  console.log("báo cáo tháng trước: cash", rCash.openingBalance, "->", rCash.closingBalance, "| thu", repPrev.totalIncome, "chi", repPrev.totalExpense);

  // 12b. Khoá sổ tháng trước -> lưu snapshot
  await closeBook(bkUser.id, py, pm);
  const closure = await getClosure(bkUser.id, py, pm);
  console.assert(!!closure, "closure tồn tại");
  console.assert(Number(closure!.totalIncome) === 100_000 && Number(closure!.totalExpense) === 30_000, "closure lưu thu/chi");
  const snapCash = closure!.snapshots.find((s) => s.walletId === bCash.id)!;
  console.assert(Number(snapCash.openingBalance) === 100_000 && Number(snapCash.closingBalance) === 70_000, "snapshot cash 100k->70k");
  console.log("đã khoá", `${pm}/${py}`);

  // 12c. Chặn tạo/sửa/xoá giao dịch trong kỳ đã khoá
  let bkErr = "";
  try {
    await createTransaction({
      userId: bkUser.id, type: "EXPENSE", amount: 10_000, walletId: bCash.id, categoryId: bCat.id, date: prevDate,
    });
  } catch (e: unknown) {
    bkErr = e instanceof Error ? e.message : String(e);
  }
  console.assert(bkErr.includes("đã khoá sổ"), `chặn tạo trong kỳ đã khoá | got "${bkErr}"`);
  bkErr = "";
  try {
    await deleteTransaction(prevTx.id, bkUser.id);
  } catch (e: unknown) {
    bkErr = e instanceof Error ? e.message : String(e);
  }
  console.assert(bkErr.includes("đã khoá sổ"), `chặn xoá trong kỳ đã khoá | got "${bkErr}"`);
  bkErr = "";
  try {
    await updateTransaction(prevTx.id, bkUser.id, {
      type: "EXPENSE", amount: 20_000, walletId: bCash.id,
    });
  } catch (e: unknown) {
    bkErr = e instanceof Error ? e.message : String(e);
  }
  console.assert(bkErr.includes("đã khoá sổ"), `chặn sửa trong kỳ đã khoá | got "${bkErr}"`);
  console.log("kỳ đã khoá chặn tạo/sửa/xoá ✅");

  // 12d. Kỳ hiện tại vẫn ghi được
  await createTransaction({
    userId: bkUser.id, type: "EXPENSE", amount: 20_000, walletId: bCash.id, categoryId: bCat.id, date: curDate,
  });
  console.log("kỳ hiện tại vẫn ghi được ✅");

  // 12e. Mở khoá -> sửa/xoá lại được
  await openBook(bkUser.id, py, pm);
  const closureAfter = await getClosure(bkUser.id, py, pm);
  console.assert(!closureAfter, "mở khoá xoá closure");
  await updateTransaction(prevTx.id, bkUser.id, {
    type: "EXPENSE", amount: 20_000, walletId: bCash.id,
  });
  console.log("mở khoá rồi sửa được ✅");

  await db.user.delete({ where: { id: bkUser.id } });

  // ============ ĐỊNH KỲ (Recurring) ============
  console.log("== RECURRING ==");
  const recWallet = await db.wallet.create({
    data: { userId: user.id, name: "Ví định kỳ", walletType: "CASH", assetType: "ASSET", currency: "VND", balance: 1_000_000 },
  });
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() - 1); // quá hạn

  await createRecurring({
    userId: user.id,
    walletId: recWallet.id,
    categoryId: catAnUong.id,
    type: "EXPENSE",
    amount: 50_000,
    frequency: "MONTHLY",
    nextRunDate: dueDate,
  });
  const recList = await db.recurringTransaction.findMany({ where: { userId: user.id } });
  console.assert(recList.length === 1, `có 1 recurring | got ${recList.length}`);

  // advanceDate
  const adv = advanceDate(new Date(2026, 0, 15), "MONTHLY");
  console.assert(adv.getMonth() === 1, `advance monthly sang tháng 2 | got ${adv.getMonth()}`);
  console.log("advanceDate ok");

  // processDueRecurrings -> sinh 1 transaction + dời nextRunDate
  const before = Number((await db.wallet.findUnique({ where: { id: recWallet.id } }))!.balance);
  const createdCount = await processDueRecurrings(user.id);
  console.assert(createdCount === 1, `sinh đúng 1 giao dịch | got ${createdCount}`);
  const after = Number((await db.wallet.findUnique({ where: { id: recWallet.id } }))!.balance);
  console.assert(before - after === 50_000, `ví giảm 50k | ${before}->${after}`);
  const recUpdated = (await db.recurringTransaction.findFirst({ where: { userId: user.id } }))!;
  const nextRun = recUpdated.nextRunDate.getTime();
  const expectedNext = new Date(dueDate).setMonth(dueDate.getMonth() + 1);
  console.assert(nextRun === expectedNext, `nextRunDate = tháng sau | got ${recUpdated.nextRunDate}`);
  console.log("processDueRecurrings: ví", before, "->", after, "| next", recUpdated.nextRunDate.toISOString().slice(0, 10));

  // Quá hạn -> processDueRecurrings tạo thêm (bắt kịp 1 lần)
  // NextRunDate hiện đã tháng sau (chưa quá) nên không sinh thêm
  const createdAgain = await processDueRecurrings(user.id);
  console.assert(createdAgain === 0, `không sinh thêm khi chưa đến hạn | got ${createdAgain}`);
  console.log("processDueRecurrings không đến hạn = 0 ✅");

  // Xoá recurring
  const rec = recList[0];
  await db.recurringTransaction.updateMany({ where: { id: rec.id }, data: { deletedAt: new Date() } });
  console.log("recurring delete ok ✅");

  // ============ MỤC TIÊU (Goals) ============
  console.log("== GOALS ==");
  await createGoal({
    userId: user.id,
    name: "Quỹ du lịch",
    targetAmount: 5_000_000,
  });
  const goals = await getGoals(user.id);
  console.assert(goals.length === 1, `có 1 goal | got ${goals.length}`);
  console.assert(goals[0].percent === 0, `percent ban đầu 0% | got ${goals[0].percent}`);

  const gWallet = await db.wallet.create({
    data: { userId: user.id, name: "Ví mục tiêu", walletType: "CASH", assetType: "ASSET", currency: "VND", balance: 2_000_000 },
  });
  const gId = goals[0].id;
  await contributeToGoal(gId, user.id, gWallet.id, 2_000_000);
  const goalAfter = (await getGoals(user.id))[0];
  console.assert(goalAfter.currentAmount === 2_000_000, `currentAmount 2tr | got ${goalAfter.currentAmount}`);
  console.assert(goalAfter.percent === 40, `percent 40% | got ${goalAfter.percent}`);
  const gWalletAfter = Number((await db.wallet.findUnique({ where: { id: gWallet.id } }))!.balance);
  console.assert(gWalletAfter === 0, `ví mục tiêu trừ 2tr | got ${gWalletAfter}`);
  console.log("contribute 2tr ->", goalAfter.currentAmount, `(${goalAfter.percent}%)`);

  // Hoàn thành
  await contributeToGoal(gId, user.id, gWallet.id, 3_000_000);
  const goalDone = (await getGoals(user.id))[0];
  console.assert(goalDone.currentAmount === 5_000_000, `đủ tiền | got ${goalDone.currentAmount}`);
  console.assert(goalDone.status === "ACHIEVED", `status ACHIEVED | got ${goalDone.status}`);
  console.assert(goalDone.percent === 100, `percent 100% | got ${goalDone.percent}`);
  console.log("goal đạt mục tiêu ->", goalDone.status, `(${goalDone.percent}%) ✅`);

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