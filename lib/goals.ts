import { db } from "@/lib/db";
import { applyDelta, isLiability } from "@/lib/effects";

export type CreateGoalInput = {
  userId: string;
  name: string;
  targetAmount: number;
  deadline?: Date | null;
};

export async function getGoals(userId: string) {
  const goals = await db.goal.findMany({
    where: { userId, deletedAt: null },
    orderBy: { status: "asc" },
  });
  return goals.map((g) => ({
    ...g,
    targetAmount: Number(g.targetAmount),
    currentAmount: Number(g.currentAmount),
    percent:
      Number(g.targetAmount) > 0
        ? Math.min(
            (Number(g.currentAmount) / Number(g.targetAmount)) * 100,
            100
          )
        : 0,
  }));
}

export async function createGoal(input: CreateGoalInput) {
  const name = input.name.trim();
  const targetAmount = input.targetAmount;
  if (!name) throw new Error("Tên mục tiêu không được để trống.");
  if (!targetAmount || targetAmount <= 0)
    throw new Error("Số tiền mục tiêu phải lớn hơn 0.");

  return db.goal.create({
    data: {
      userId: input.userId,
      name,
      targetAmount,
      deadline: input.deadline ?? null,
    },
  });
}

export async function updateGoal(
  id: string,
  userId: string,
  input: Partial<Omit<CreateGoalInput, "userId">>
) {
  const existing = await db.goal.findFirst({
    where: { id, userId, deletedAt: null },
  });
  if (!existing) throw new Error("Mục tiêu không tồn tại.");

  const name =
    input.name !== undefined && input.name.trim() !== ""
      ? input.name.trim()
      : existing.name;
  const targetAmount =
    input.targetAmount !== undefined && input.targetAmount > 0
      ? input.targetAmount
      : existing.targetAmount;
  const deadline =
    input.deadline !== undefined ? input.deadline : existing.deadline;

  await db.goal.updateMany({
    where: { id, userId, deletedAt: null },
    data: { name, targetAmount, deadline },
  });
  return true;
}

/**
 * Nộp thêm tiền vào mục tiêu (tăng currentAmount, không tạo giao dịch).
 */
export async function contributeToGoal(
  id: string,
  userId: string,
  walletId: string,
  amount: number
) {
  const amountNum = Number(amount);
  if (!amountNum || amountNum <= 0)
    throw new Error("Số tiền nộp phải lớn hơn 0.");

  const goal = await db.goal.findFirst({
    where: { id, userId, deletedAt: null },
  });
  if (!goal) throw new Error("Mục tiêu không tồn tại.");

  // Trừ tiền từ ví được chọn
  const wallet = await db.wallet.findFirst({
    where: { id: walletId, userId, deletedAt: null },
  });
  if (!wallet) throw new Error("Ví không tồn tại.");

  const effect = applyDelta(isLiability(wallet), -amountNum);
  await db.wallet.update({
    where: { id: wallet.id },
    data: { balance: Number(wallet.balance) + effect },
  });

  const newCurrent = Number(goal.currentAmount) + amountNum;
  await db.goal.updateMany({
    where: { id, userId, deletedAt: null },
    data: {
      currentAmount: newCurrent,
      status: newCurrent >= Number(goal.targetAmount) ? "ACHIEVED" : "ACTIVE",
    },
  });

  return true;
}

export async function deleteGoal(id: string, userId: string) {
  await db.goal.updateMany({
    where: { id, userId },
    data: { deletedAt: new Date() },
  });
  return true;
}

export async function setGoalStatus(
  id: string,
  userId: string,
  status: "ACTIVE" | "ACHIEVED"
) {
  await db.goal.updateMany({
    where: { id, userId, deletedAt: null },
    data: { status },
  });
  return true;
}
