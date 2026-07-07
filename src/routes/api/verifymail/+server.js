// src/routes/api/verify-email/+server.js
import { db } from '$lib/server/db/index.js';
import { users } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { verifyCode } from '$lib/server/verification.js';
import { createSession, SESSION_COOKIE } from '$lib/server/auth.js';
import { json } from '@sveltejs/kit';
import { createNotification } from '$lib/server/notifications.js';

export async function POST({ request, cookies }) {
	const { email, code } = await request.json();

	if (!email || !code) {
		return json({ error: 'Missing fields' }, { status: 400 });
	}

	const [user] = await db.select().from(users).where(eq(users.email, email));
	if (!user) {
		return json({ error: 'Invalid email or code' }, { status: 400 });
	}

	if (user.emailVerified) {
		return json({ error: 'Email already verified' }, { status: 400 });
	}

	const result = await verifyCode(user.id, code);
	if (!result.ok) {
		return json({ error: result.error }, { status: 400 });
	}

	await db.update(users).set({ emailVerified: true }).where(eq(users.id, user.id));
	await createNotification(
		user.id,
		'account_created',
		'Welcome to UMC!',
		'Your account has been created.',
		null,
		null   // no actor — system-generated, placeholder image will show
	);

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