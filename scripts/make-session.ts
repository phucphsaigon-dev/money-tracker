// Dev helper: tạo user demo (có data mặc định) và in session cookie hợp lệ
// Usage: npx tsx scripts/make-session.ts [email] [password]
import "dotenv/config";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";

import { db } from "../lib/db";
import { createDefaultData } from "../lib/seed";

const email = process.argv[2] ?? "demo@money.local";
const password = process.argv[3] ?? "demo123456";

async function main() {
  const existing = await db.user.findUnique({ where: { email } });
  let user = existing;
  if (!user) {
    await db.user.upsert({
      where: { email },
      update: {},
      create: { email, name: "Demo", passwordHash: await bcrypt.hash(password, 10) },
    });
    user = existing ?? (await db.user.findUnique({ where: { email } }))!;
  }
  await createDefaultData(user.id);

  const jwt = await new SignJWT({ userId: user.id })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(new TextEncoder().encode(process.env.AUTH_SECRET));

  console.log("EMAIL=" + email);
  console.log("PASSWORD=" + password);
  console.log("SESSION=" + jwt);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());