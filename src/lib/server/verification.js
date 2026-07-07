// src/lib/server/verification.js
import crypto from 'node:crypto';
import { db } from '$lib/server/db/index.js';
import { verificationCodes } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';

export function generateCode() {
  // 6-digit numeric code, e.g. "042817"
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export function hashCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

export async function createVerificationCode(userId) {
  const code = generateCode();
  const codeHash = hashCode(code);

  await db.insert(verificationCodes).values({
    id: crypto.randomUUID(),
    userId,
    codeHash,
    expiresAt: new Date(Date.now() + 1000 * 60 * 15), // 15 min
    attempts: 0,
    createdAt: new Date(),
  });

  return code; // raw code, only returned here to be emailed — never stored raw
}

export async function verifyCode(userId, submittedCode) {
  const record = await db.query.verificationCodes.findFirst({
    where: eq(verificationCodes.userId, userId),
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });

  if (!record) return { ok: false, error: 'No verification code found' };
  if (record.expiresAt < new Date()) return { ok: false, error: 'Code expired' };
  if (record.attempts >= 5) return { ok: false, error: 'Too many attempts' };

  const submittedHash = hashCode(submittedCode);
  if (submittedHash !== record.codeHash) {
    await db.update(verificationCodes)
      .set({ attempts: record.attempts + 1 })
      .where(eq(verificationCodes.id, record.id));
    return { ok: false, error: 'Incorrect code' };
  }

  await db.delete(verificationCodes).where(eq(verificationCodes.id, record.id));
  return { ok: true };
}