"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";
import {
  LoginFormSchema,
  RegisterFormSchema,
  type AuthFormState,
} from "@/lib/definitions";
import { createDefaultData } from "@/lib/seed";

export async function register(
  state: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const validated = RegisterFormSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors };
  }

  const { name, email, password } = validated.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return { message: "Email này đã được đăng ký." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const user = await db.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: { name, email, passwordHash },
      });
      await createDefaultData(created.id);
      return created;
    });

    await createSession(user.id);
  } catch {
    return { message: "Có lỗi xảy ra khi tạo tài khoản. Vui lòng thử lại." };
  }

  redirect("/dashboard");
}

export async function login(
  state: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const validated = LoginFormSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors };
  }

  const { email, password } = validated.data;

  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.deletedAt) {
    return { message: "Email hoặc mật khẩu không đúng." };
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return { message: "Email hoặc mật khẩu không đúng." };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}