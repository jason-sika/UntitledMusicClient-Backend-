import crypto from 'node:crypto';
import { db } from '$lib/server/db/index.js';
import { accountDeletions } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';

export function generateDeletionToken() {
    return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

export async function createDeletionToken(userId) {
    const token = generateDeletionToken();
    const tokenHash = hashToken(token);

    await db.insert(accountDeletions).values({
        id: crypto.randomUUID(),
        userId,
        tokenHash,
        expiresAt: new Date(Date.now() + 1000 * 60 * 30), // 30 min
        createdAt: new Date(),
    });

    return token; // raw token, only returned here to be emailed — never stored raw
}

export async function verifyDeletionToken(submittedToken) {
    const tokenHash = hashToken(submittedToken);

    const record = await db.query.accountDeletions.findFirst({
        where: eq(accountDeletions.tokenHash, tokenHash),
    });

    if (!record) return { ok: false, error: 'Invalid or already-used link' };
    if (record.expiresAt < new Date()) {
        await db.delete(accountDeletions).where(eq(accountDeletions.id, record.id));
        return { ok: false, error: 'This link has expired' };
    }

    await db.delete(accountDeletions).where(eq(accountDeletions.id, record.id));
    return { ok: true, userId: record.userId };
}