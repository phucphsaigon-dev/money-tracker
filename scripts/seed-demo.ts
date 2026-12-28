// Seed dữ liệu demo cho Money Tracker (idempotent).
// Usage:
//   npm run seed:demo             # seed nếu user demo chưa có giao dịch
//   npm run seed:demo -- --reset  # xoá dữ liệu của user demo rồi seed lại
//
// Có thể tuỳ chỉnh qua biến môi trường: DEMO_EMAIL, DEMO_PASSWORD.
import "dotenv/config";
import bcrypt from "bcryptjs";

import { db } from "../lib/db";
import { closeBook } from "../lib/book";
import { createRecurring } from "../lib/recurring";
import { createDefaultData } from "../lib/seed";
import { createTransaction, type TransactionType } from "../lib/transactions";

const email = process.env.DEMO_EMAIL ?? "demo@money.local";
const password = process.env.DEMO_PASSWORD ?? "demo123456";
const reset = process.argv.includes("--reset");

type TxSeed = {
  monthIndex: number;
  day: number;
  type: TransactionType;
  amount: number;
  wallet: string;
  category?: string;
  note: string;
  toWallet?: string;
};

async function wipeUserData(userId: string) {
  // Xoá theo thứ tự phụ thuộc khoá ngoại; chỉ tác động đúng user demo.
  await db.bookClosure.deleteMany({ where: { userId } });
  await db.transaction.deleteMany({ where: { userId } });
  await db.recurringTransaction.deleteMany({ where: { userId } });
  await db.budget.deleteMany({ where: { userId } });
  await db.template.deleteMany({ where: { userId } });
  await db.goal.deleteMany({ where: { userId } });
  await db.category.deleteMany({ where: { userId } });
  await db.wallet.deleteMany({ where: { userId } });
}

async function main() {
  const now = new Date();
  const year = now.getFullYear();
  const currentMonthIndex = now.getMonth(); // 0-based
  const prevMonthIndex = currentMonthIndex - 1; // JS tự xử lý lùi năm khi cần
  const prevMonthDate = new Date(year, prevMonthIndex, 1, 12);
  const prevMonthNumber = prevMonthDate.getMonth() + 1;
  const currentMonthNumber = currentMonthIndex + 1;

  const dayOf = (monthIndex: number, day: number, hour = 12) =>
    new Date(year, monthIndex, day, hour, 0, 0, 0);
  const nextMonthDay = (day: number, hour = 8) =>
    new Date(year, currentMonthIndex + 1, day, hour, 0, 0, 0);

  let user = await db.user.findUnique({ where: { email } });
  if (user && !reset) {
    const txCount = await db.transaction.count({ where: { userId: user.id } });
    if (txCount > 0) {
      console.log(
        `ℹ️  ${email} đã có ${txCount} giao dịch — bỏ qua seed. Dùng "npm run seed:demo -- --reset" để tạo lại.`
      );
      return;
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);
  if (user) {
    await wipeUserData(user.id);
    user = await db.user.update({
      where: { id: user.id },
      data: { name: "Demo", passwordHash, deletedAt: null },
    });
  } else {
    user = await db.user.create({
      data: { name: "Demo", email, passwordHash },
    });
  }

  // 16 danh mục mặc định (6 thu + 10 chi) + ví "Tiền mặt".
  await createDefaultData(user.id);

  const defaultWallet = await db.wallet.findFirstOrThrow({
    where: { userId: user.id, name: "Tiền mặt" },
  });
  await db.wallet.update({
    where: { id: defaultWallet.id },
    data: { icon: "💵" },
  });

  await db.wallet.createMany({
    data: [
      {
        userId: user.id,
        name: "Tiền gửi VPB",
        walletType: "BANK",
        assetType: "ASSET",
        icon: "🏦",
      },
      {
        userId: user.id,
        name: "Tiền gửi MBV",
        walletType: "BANK",
        assetType: "ASSET",
        icon: "🏦",
      },
      {
        userId: user.id,
        name: "Ví Momo",
        walletType: "E_WALLET",
        assetType: "ASSET",
        icon: "📱",
      },
      {
        userId: user.id,
        name: "Thẻ visa VPB",
        walletType: "CREDIT_CARD",
        assetType: "LIABILITY",
        creditLimit: 50_000_000,
        icon: "💳",
      },
    ],
  });

  const wallets = await db.wallet.findMany({ where: { userId: user.id } });
  const walletByName = new Map(wallets.map((w) => [w.name, w.id]));
  const walletId = (name: string) => {
    const id = walletByName.get(name);
    if (!id) throw new Error(`Không tìm thấy ví: ${name}`);
    return id;
  };

  const categories = await db.category.findMany({
    where: { userId: user.id, deletedAt: null },
  });
  const categoryId = (type: "INCOME" | "EXPENSE", name: string) => {
    const cat = categories.find((c) => c.type === type && c.name === name);
    if (!cat) throw new Error(`Không tìm thấy danh mục ${type}: ${name}`);
    return cat.id;
  };

  // ----- Giao dịch tháng trước (8 giao dịch -> sẽ khoá sổ) -----
  const prevMonthTxs: TxSeed[] = [
    {
      monthIndex: prevMonthIndex,
      day: 1,
      type: "INCOME",
      amount: 28_500_000,
      wallet: "Tiền gửi VPB",
      category: "Lương",
      note: `Lương tháng ${prevMonthNumber}`,
    },
    {
      monthIndex: prevMonthIndex,
      day: 3,
      type: "EXPENSE",
      amount: 8_000_000,
      wallet: "Tiền gửi VPB",
      category: "Nhà ở",
      note: `Tiền thuê nhà tháng ${prevMonthNumber}`,
    },
    {
      monthIndex: prevMonthIndex,
      day: 5,
      type: "EXPENSE",
      amount: 1_180_000,
      wallet: "Tiền gửi VPB",
      category: "Hóa đơn",
      note: `Tiền điện + nước tháng ${prevMonthNumber}`,
    },
    {
      monthIndex: prevMonthIndex,
      day: 7,
      type: "EXPENSE",
      amount: 220_000,
      wallet: "Tiền gửi VPB",
      category: "Hóa đơn",
      note: `Internet VNPT tháng ${prevMonthNumber}`,
    },
    {
      monthIndex: prevMonthIndex,
      day: 9,
      type: "EXPENSE",
      amount: 2_350_000,
      wallet: "Tiền gửi VPB",
      category: "Ăn uống",
      note: `Đi chợ và ăn uống tháng ${prevMonthNumber}`,
    },
    {
      monthIndex: prevMonthIndex,
      day: 14,
      type: "EXPENSE",
      amount: 890_000,
      wallet: "Tiền gửi VPB",
      category: "Di chuyển",
      note: `Xăng xe + Grab tháng ${prevMonthNumber}`,
    },
    {
      monthIndex: prevMonthIndex,
      day: 19,
      type: "EXPENSE",
      amount: 1_200_000,
      wallet: "Tiền gửi VPB",
      category: "Mua sắm",
      note: "Đồ dùng gia đình",
    },
    {
      monthIndex: prevMonthIndex,
      day: 24,
      type: "EXPENSE",
      amount: 450_000,
      wallet: "Tiền gửi VPB",
      category: "Giải trí",
      note: "Xem phim + cà phê",
    },
  ];

  // ----- Giao dịch tháng hiện tại (34 giao dịch) -----
  const currentMonthTxs: TxSeed[] = [
    {
      monthIndex: currentMonthIndex,
      day: 1,
      type: "INCOME",
      amount: 28_500_000,
      wallet: "Tiền gửi VPB",
      category: "Lương",
      note: `Lương tháng ${currentMonthNumber}`,
    },
    {
      monthIndex: currentMonthIndex,
      day: 1,
      type: "TRANSFER",
      amount: 3_000_000,
      wallet: "Tiền gửi VPB",
      note: "Nạp ví Momo",
      toWallet: "Ví Momo",
    },
    {
      monthIndex: currentMonthIndex,
      day: 1,
      type: "EXPENSE",
      amount: 45_000,
      wallet: "Ví Momo",
      category: "Ăn uống",
      note: "Cà phê sáng",
    },
    {
      monthIndex: currentMonthIndex,
      day: 2,
      type: "EXPENSE",
      amount: 60_000,
      wallet: "Ví Momo",
      category: "Di chuyển",
      note: "Grab đi làm",
    },
    {
      monthIndex: currentMonthIndex,
      day: 3,
      type: "EXPENSE",
      amount: 8_000_000,
      wallet: "Tiền gửi VPB",
      category: "Nhà ở",
      note: `Tiền thuê nhà tháng ${currentMonthNumber}`,
    },
    {
      monthIndex: currentMonthIndex,
      day: 4,
      type: "EXPENSE",
      amount: 1_250_000,
      wallet: "Tiền gửi VPB",
      category: "Hóa đơn",
      note: `Tiền điện + nước tháng ${currentMonthNumber}`,
    },
    {
      monthIndex: currentMonthIndex,
      day: 5,
      type: "TRANSFER",
      amount: 10_000_000,
      wallet: "Tiền gửi VPB",
      note: "Chuyển vào quỹ tiết kiệm",
      toWallet: "Tiền gửi MBV",
    },
    {
      monthIndex: currentMonthIndex,
      day: 5,
      type: "EXPENSE",
      amount: 1_890_000,
      wallet: "Thẻ visa VPB",
      category: "Mua sắm",
      note: "Quần áo cuối tuần",
    },
    {
      monthIndex: currentMonthIndex,
      day: 6,
      type: "EXPENSE",
      amount: 320_000,
      wallet: "Tiền gửi VPB",
      category: "Ăn uống",
      note: "Ăn tối gia đình",
    },
    {
      monthIndex: currentMonthIndex,
      day: 7,
      type: "EXPENSE",
      amount: 220_000,
      wallet: "Tiền gửi VPB",
      category: "Hóa đơn",
      note: `Internet VNPT tháng ${currentMonthNumber}`,
    },
    {
      monthIndex: currentMonthIndex,
      day: 8,
      type: "TRANSFER",
      amount: 1_500_000,
      wallet: "Tiền gửi VPB",
      note: "Rút tiền mặt",
      toWallet: "Tiền mặt",
    },
    {
      monthIndex: currentMonthIndex,
      day: 8,
      type: "EXPENSE",
      amount: 180_000,
      wallet: "Ví Momo",
      category: "Giải trí",
      note: "Vé xem phim",
    },
    {
      monthIndex: currentMonthIndex,
      day: 9,
      type: "EXPENSE",
      amount: 75_000,
      wallet: "Tiền mặt",
      category: "Ăn uống",
      note: "Bún bò Huế",
    },
    {
      monthIndex: currentMonthIndex,
      day: 10,
      type: "EXPENSE",
      amount: 150_000,
      wallet: "Ví Momo",
      category: "Hóa đơn",
      note: "Nạp điện thoại",
    },
    {
      monthIndex: currentMonthIndex,
      day: 11,
      type: "EXPENSE",
      amount: 450_000,
      wallet: "Tiền mặt",
      category: "Y tế",
      note: "Mua thuốc",
    },
    {
      monthIndex: currentMonthIndex,
      day: 11,
      type: "INCOME",
      amount: 6_000_000,
      wallet: "Tiền gửi VPB",
      category: "Kinh doanh",
      note: "Nhận tiền dự án freelance",
    },
    {
      monthIndex: currentMonthIndex,
      day: 12,
      type: "EXPENSE",
      amount: 260_000,
      wallet: "Tiền mặt",
      category: "Ăn uống",
      note: "Đi chợ cuối tuần",
    },
    {
      monthIndex: currentMonthIndex,
      day: 13,
      type: "EXPENSE",
      amount: 500_000,
      wallet: "Tiền gửi VPB",
      category: "Giáo dục",
      note: "Khóa học online",
    },
    {
      monthIndex: currentMonthIndex,
      day: 14,
      type: "EXPENSE",
      amount: 100_000,
      wallet: "Tiền mặt",
      category: "Di chuyển",
      note: "Đổ xăng",
    },
    {
      monthIndex: currentMonthIndex,
      day: 15,
      type: "EXPENSE",
      amount: 2_450_000,
      wallet: "Thẻ visa VPB",
      category: "Mua sắm",
      note: "Tai nghe Bluetooth",
    },
    {
      monthIndex: currentMonthIndex,
      day: 16,
      type: "EXPENSE",
      amount: 420_000,
      wallet: "Ví Momo",
      category: "Ăn uống",
      note: "Tiệc cuối năm công ty",
    },
    {
      monthIndex: currentMonthIndex,
      day: 17,
      type: "EXPENSE",
      amount: 1_500_000,
      wallet: "Thẻ visa VPB",
      category: "Du lịch",
      note: "Đặt vé máy bay Đà Nẵng",
    },
    {
      monthIndex: currentMonthIndex,
      day: 18,
      type: "EXPENSE",
      amount: 650_000,
      wallet: "Tiền gửi VPB",
      category: "Nhà ở",
      note: "Sửa điều hòa",
    },
    {
      monthIndex: currentMonthIndex,
      day: 19,
      type: "EXPENSE",
      amount: 180_000,
      wallet: "Ví Momo",
      category: "Ăn uống",
      note: "Cà phê với bạn",
    },
    {
      monthIndex: currentMonthIndex,
      day: 20,
      type: "EXPENSE",
      amount: 300_000,
      wallet: "Tiền gửi VPB",
      category: "Giải trí",
      note: `Gói tập gym tháng ${currentMonthNumber}`,
    },
    {
      monthIndex: currentMonthIndex,
      day: 21,
      type: "EXPENSE",
      amount: 85_000,
      wallet: "Ví Momo",
      category: "Di chuyển",
      note: "Taxi sân bay",
    },
    {
      monthIndex: currentMonthIndex,
      day: 22,
      type: "EXPENSE",
      amount: 150_000,
      wallet: "Tiền mặt",
      category: "Ăn uống",
      note: "Bữa trưa văn phòng",
    },
    {
      monthIndex: currentMonthIndex,
      day: 23,
      type: "EXPENSE",
      amount: 980_000,
      wallet: "Ví Momo",
      category: "Mua sắm",
      note: "Quà Giáng sinh",
    },
    {
      monthIndex: currentMonthIndex,
      day: 23,
      type: "EXPENSE",
      amount: 30_000,
      wallet: "Tiền mặt",
      category: "Ăn uống",
      note: "Trà sữa",
    },
    {
      monthIndex: currentMonthIndex,
      day: 24,
      type: "EXPENSE",
      amount: 1_200_000,
      wallet: "Thẻ visa VPB",
      category: "Ăn uống",
      note: "Tiệc Giáng sinh gia đình",
    },
    {
      monthIndex: currentMonthIndex,
      day: 25,
      type: "EXPENSE",
      amount: 900_000,
      wallet: "Tiền gửi VPB",
      category: "Hóa đơn",
      note: "Tiền nước + phí rác",
    },
    {
      monthIndex: currentMonthIndex,
      day: 25,
      type: "EXPENSE",
      amount: 120_000,
      wallet: "Ví Momo",
      category: "Di chuyển",
      note: "Grab đi ăn tối",
    },
    {
      monthIndex: currentMonthIndex,
      day: 26,
      type: "EXPENSE",
      amount: 55_000,
      wallet: "Tiền mặt",
      category: "Ăn uống",
      note: "Cà phê sáng",
    },
    {
      monthIndex: currentMonthIndex,
      day: 26,
      type: "EXPENSE",
      amount: 420_000,
      wallet: "Tiền gửi VPB",
      category: "Mua sắm",
      note: "Sách cuối tuần",
    },
  ];

  for (const tx of [...prevMonthTxs, ...currentMonthTxs]) {
    const date = dayOf(tx.monthIndex, tx.day);
    await createTransaction({
      userId: user.id,
      type: tx.type,
      amount: tx.amount,
      walletId: walletId(tx.wallet),
      categoryId:
        tx.category && tx.type !== "TRANSFER"
          ? categoryId(tx.type as "INCOME" | "EXPENSE", tx.category)
          : null,
      date,
      note: tx.note,
      toWalletId: tx.toWallet ? walletId(tx.toWallet) : null,
    });
  }

  // ----- Ngân sách tháng hiện tại (7 ngân sách) -----
  const budgetSeed: { category?: string; amount: number }[] = [
    { category: "Ăn uống", amount: 4_000_000 },
    { category: "Di chuyển", amount: 800_000 },
    { category: "Mua sắm", amount: 3_500_000 },
    { category: "Giải trí", amount: 600_000 },
    { category: "Hóa đơn", amount: 3_000_000 },
    { category: "Nhà ở", amount: 9_000_000 },
    { amount: 25_000_000 },
  ];
  await db.budget.createMany({
    data: budgetSeed.map((b) => ({
      userId: user.id,
      categoryId: b.category ? categoryId("EXPENSE", b.category) : null,
      period: "MONTHLY" as const,
      amount: b.amount,
      month: dayOf(currentMonthIndex, 1),
    })),
  });

  // ----- Mục tiêu tiết kiệm (3 mục tiêu) -----
  await db.goal.createMany({
    data: [
      {
        userId: user.id,
        name: "Quỹ khẩn cấp",
        targetAmount: 50_000_000,
        currentAmount: 22_500_000,
        deadline: new Date(year, currentMonthIndex + 6, 28, 10),
        status: "ACTIVE",
      },
      {
        userId: user.id,
        name: "Du lịch Đà Nẵng",
        targetAmount: 8_000_000,
        currentAmount: 3_200_000,
        deadline: new Date(year, currentMonthIndex + 3, 14, 10),
        status: "ACTIVE",
      },
      {
        userId: user.id,
        name: "Mua laptop mới",
        targetAmount: 30_000_000,
        currentAmount: 30_000_000,
        deadline: new Date(year, currentMonthIndex + 1, 25, 10),
        status: "ACHIEVED",
      },
    ],
  });

  // ----- Mẫu giao dịch nhanh (4 mẫu) -----
  await db.template.createMany({
    data: [
      {
        userId: user.id,
        name: "Cà phê sáng",
        amount: 35_000,
        categoryId: categoryId("EXPENSE", "Ăn uống"),
        note: "Cà phê sáng",
        sortOrder: 1,
      },
      {
        userId: user.id,
        name: "Ăn trưa văn phòng",
        amount: 50_000,
        categoryId: categoryId("EXPENSE", "Ăn uống"),
        note: "Ăn trưa văn phòng",
        sortOrder: 2,
      },
      {
        userId: user.id,
        name: "Grab đi làm",
        amount: 45_000,
        categoryId: categoryId("EXPENSE", "Di chuyển"),
        note: "Grab đi làm",
        sortOrder: 3,
      },
      {
        userId: user.id,
        name: "Đi chợ cuối tuần",
        amount: 300_000,
        categoryId: categoryId("EXPENSE", "Ăn uống"),
        note: "Đi chợ cuối tuần",
        sortOrder: 4,
      },
    ],
  });

  // ----- Giao dịch định kỳ (5 mục, 4 đang bật + 1 tạm tắt) -----
  const recurringSeed = [
    {
      type: "INCOME" as const,
      amount: 28_500_000,
      wallet: "Tiền gửi VPB",
      category: categoryId("INCOME", "Lương"),
      nextRunDate: nextMonthDay(1),
      active: true,
    },
    {
      type: "EXPENSE" as const,
      amount: 8_000_000,
      wallet: "Tiền gửi VPB",
      category: categoryId("EXPENSE", "Nhà ở"),
      nextRunDate: nextMonthDay(3),
      active: true,
    },
    {
      type: "EXPENSE" as const,
      amount: 220_000,
      wallet: "Tiền gửi VPB",
      category: categoryId("EXPENSE", "Hóa đơn"),
      nextRunDate: nextMonthDay(7),
      active: true,
    },
    {
      type: "EXPENSE" as const,
      amount: 300_000,
      wallet: "Tiền gửi VPB",
      category: categoryId("EXPENSE", "Giải trí"),
      nextRunDate: nextMonthDay(20),
      active: true,
    },
    {
      type: "EXPENSE" as const,
      amount: 260_000,
      wallet: "Thẻ visa VPB",
      category: categoryId("EXPENSE", "Giải trí"),
      nextRunDate: nextMonthDay(25),
      active: false,
    },
  ];
  for (const r of recurringSeed) {
    const created = await createRecurring({
      userId: user.id,
      walletId: walletId(r.wallet),
      categoryId: r.category,
      type: r.type,
      amount: r.amount,
      frequency: "MONTHLY",
      nextRunDate: r.nextRunDate,
    });
    if (!r.active) {
      await db.recurringTransaction.update({
        where: { id: created.id },
        data: { isActive: false },
      });
    }
  }

  // ----- Khoá sổ tháng trước (1 kỳ + 5 snapshot ví) -----
  await closeBook(
    user.id,
    prevMonthDate.getFullYear(),
    prevMonthDate.getMonth() + 1
  );

  const [
    categoryCount,
    walletCount,
    transactionCount,
    budgetCount,
    goalCount,
    templateCount,
    recurringCount,
    closures,
  ] = await Promise.all([
    db.category.count({ where: { userId: user.id, deletedAt: null } }),
    db.wallet.count({ where: { userId: user.id, deletedAt: null } }),
    db.transaction.count({ where: { userId: user.id, deletedAt: null } }),
    db.budget.count({ where: { userId: user.id, deletedAt: null } }),
    db.goal.count({ where: { userId: user.id, deletedAt: null } }),
    db.template.count({ where: { userId: user.id } }),
    db.recurringTransaction.count({ where: { userId: user.id } }),
    db.bookClosure.findMany({
      where: { userId: user.id },
      include: { _count: { select: { snapshots: true } } },
    }),
  ]);

  console.log(`✅ Đã seed dữ liệu demo cho ${email}`);
  console.log({
    categories: categoryCount,
    wallets: walletCount,
    transactions: transactionCount,
    budgets: budgetCount,
    goals: goalCount,
    templates: templateCount,
    recurring: recurringCount,
    bookClosures: closures.length,
    bookClosureSnapshots: closures.reduce((s, c) => s + c._count.snapshots, 0),
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
