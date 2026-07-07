// src/lib/server/youtube.js
import { db } from './db/index.js';
import { youtubeAccounts } from './db/schema.js';
import { eq } from 'drizzle-orm';
import { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } from '$env/static/private';

export async function getValidAccessToken(userId) {
    const [account] = await db
        .select()
        .from(youtubeAccounts)
        .where(eq(youtubeAccounts.userId, userId));

    if (!account) return null;

    if (account.expiresAt > new Date()) {
        return account.accessToken; // still valid
    }

    // refresh it
    const res = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: GOOGLE_CLIENT_ID,
            client_secret: GOOGLE_CLIENT_SECRET,
            refresh_token: account.refreshToken,
            grant_type: 'refresh_token',
        }),
    });

    const data = await res.json();
    if (!res.ok) return null; // refresh token revoked/invalid

    await db
        .update(youtubeAccounts)
        .set({
            accessToken: data.access_token,
            expiresAt: new Date(Date.now() + data.expires_in * 1000),
        })
        .where(eq(youtubeAccounts.userId, userId));

    return data.access_token;
}