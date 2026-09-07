import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { decrypt } from "@/lib/session";
import type { SessionPayload } from "@/lib/session";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const session = await decrypt(cookieStore.get("session")?.value);
  if (!session?.userId) return null;

  const user = await db.user.findFirst({
    where: { id: session.userId, deletedAt: null },
    select: {
      id: true,
      name: true,
      email: true,
      currency: true,
      createdAt: true,
    },
  });

  return user;
}

export const getSessionUser = cache(async (): Promise<SessionPayload | null> => {
  const cookieStore = await cookies();
  const session = await decrypt(cookieStore.get("session")?.value);
  return session;
});

export async function verifySession() {
  const session = await getSessionUser();
  if (!session?.userId) {
    redirect("/login");
  }
  return session;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}