import { db } from '$lib/server/db/index.js';
import { users } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { verifyPassword, createSession, SESSION_COOKIE } from '$lib/server/auth.js';
import { json } from '@sveltejs/kit';

export async function POST({ request, cookies }) {
	const { email, password } = await request.json();

	const [user] = await db.select().from(users).where(eq(users.email, email));
	if (!user) return json({ error: 'Invalid credentials' }, { status: 400 });

	const valid = await verifyPassword(user.passwordHash, password);
	if (!valid) return json({ error: 'Invalid credentials' }, { status: 400 });

	if (!user.emailVerified) {
		return json({ error: 'Please verify your email before logging in' }, { status: 403 });
	}

	const token = await createSession(user.id);
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'none',
		secure: true,
		maxAge: 60 * 60 * 24 * 30
	});

	return json({ success: true, email: user.email });
}