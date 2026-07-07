import { db } from './db/index.js';
import { sessions, users } from './db/schema.js';
import { eq } from 'drizzle-orm';
import argon2 from 'argon2';
import crypto from 'node:crypto';

export const SESSION_COOKIE = 'session';
const SESSION_DURATION = 1000 * 60 * 60 * 24 * 30; // 30 days

export async function hashPassword(password) {
    return argon2.hash(password, {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1
    });
}

export async function verifyPassword(hash, password) {
    return argon2.verify(hash, password);
}

export async function createSession(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + SESSION_DURATION;
    await db.insert(sessions).values({ id: token, userId, expiresAt });
    return token;
}

export async function validateSession(token) {
    if (!token) return null;
    const [session] = await db.select().from(sessions).where(eq(sessions.id, token));
    if (!session || session.expiresAt < Date.now()) return null;

    const [user] = await db
        .select({
            id: users.id,
            email: users.email,
            username: users.username,
            displayname: users.displayname,
            emailVerified: users.emailVerified,
            pfpUrl: users.pfpUrl,
            bannerUrl: users.bannerUrl,
            isAdmin: users.isAdmin,
            status: users.status
        })
        .from(users)
        .where(eq(users.id, session.userId));

    return user ?? null;
}

export async function invalidateSession(token) {
    await db.delete(sessions).where(eq(sessions.id, token));
}