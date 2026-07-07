// src/routes/api/change-password/+server.js
import { db } from '$lib/server/db/index.js';
import { users } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { verifyPassword, hashPassword } from '$lib/server/auth.js';
import { json } from '@sveltejs/kit';

export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { currentPassword, newPassword } = await request.json();

    if (!currentPassword || !newPassword) {
        return json({ error: 'Missing fields' }, { status: 400 });
    }

    if (newPassword.length < 8) {
        return json({ error: 'New password must be at least 8 characters' }, { status: 400 });
    }

    const [user] = await db.select().from(users).where(eq(users.id, locals.user.id));

    const valid = await verifyPassword(user.passwordHash, currentPassword);
    if (!valid) {
        return json({ error: 'Current password is incorrect' }, { status: 400 });
    }

    const newHash = await hashPassword(newPassword);
    await db.update(users).set({ passwordHash: newHash }).where(eq(users.id, user.id));

    return json({ success: true });
}