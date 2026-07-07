// src/routes/api/resend-code/+server.js
import { db } from '$lib/server/db/index.js';
import { users } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { createVerificationCode } from '$lib/server/verification.js';
import { sendVerificationEmail } from '$lib/server/email.js';
import { json } from '@sveltejs/kit';

export async function POST({ request }) {
	const { email } = await request.json();
	if (!email) return json({ error: 'Missing email' }, { status: 400 });

	const [user] = await db.select().from(users).where(eq(users.email, email));
	if (!user) return json({ error: 'Invalid email' }, { status: 400 });
	if (user.emailVerified) return json({ error: 'Already verified' }, { status: 400 });

	const code = await createVerificationCode(user.id);
	await sendVerificationEmail(email, code);

	return json({ success: true });
}