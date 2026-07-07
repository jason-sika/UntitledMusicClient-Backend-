import { db } from '$lib/server/db/index.js';
import { users } from '$lib/server/db/schema.js';
import { hashPassword } from '$lib/server/auth.js';
import crypto from 'node:crypto';
import { json } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { createVerificationCode } from '$lib/server/verification.js';
import { sendVerificationEmail } from '$lib/server/email.js';
import { RESERVED_USERNAMES } from '$lib/server/reservedusers.js';
import { Filter } from 'bad-words';
const filter = new Filter();

const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

export async function POST({ request }) {
  const { email, password, username, displayname } = await request.json();

  if (!email || !password || !username) {
    return json({ error: 'Missing fields' }, { status: 400 });
  }

  const normalizedUsername = username.trim().toLowerCase().replace(/^@/, '');

  if (!USERNAME_REGEX.test(normalizedUsername)) {
    return json(
      { error: 'Username must be 3-20 characters: letters, numbers, underscores only' },
      { status: 400 }
    );
  }

  const RESERVED = [
    'api', 'admin', 'login', 'signup', 'settings', 'app',
    'root', 'support', 'help', 'about', 'contact', 'terms',
    'privacy', 'auth', 'youtube', 'system', 'null', 'undefined',
    'umc', 'staff', 'moderator', 'mod', 'official', 'untitledmusicapp', 'jasonsika', 'jason', 'jtohonou', 'sika', 'jasonsikatn', 'boochy', 'boochysans',
  ];
  if (RESERVED.includes(normalizedUsername)) {
    return json({ error: 'This username is reserved' }, { status: 400 });
  }

  const existingUsername = await db.query.users.findFirst({
    where: eq(users.username, normalizedUsername),
  });
  if (existingUsername) {
    return json({ error: 'Username already taken' }, { status: 400 });
  }
  if (RESERVED_USERNAMES.includes(normalizedUsername)) {
    return json({ error: 'This username is reserved' }, { status: 400 });
  }
  if (filter.isProfane(normalizedUsername)) {
    return json({ error: 'This username is not allowed' }, { status: 400 });
  }

  const passwordHash = await hashPassword(password);
  const id = crypto.randomUUID();

  try {
    await db.insert(users).values({
      id,
      email,
      passwordHash,
      username: normalizedUsername,
      displayname: displayname || null,
    });
  } catch (err) {
    console.error('Signup insert error:', err);
    const message = err?.message || '';

    if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE' && message.includes('users.username')) {
      return json({ error: 'Username already taken' }, { status: 400 });
    }
    if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE' && message.includes('users.email')) {
      return json({ error: 'Email already in use' }, { status: 400 });
    }
    return json({ error: 'Could not create account' }, { status: 500 });
  }

  const code = await createVerificationCode(id);
  await sendVerificationEmail(email, code);

  return json({ success: true, email, username: normalizedUsername, needsVerification: true });
}