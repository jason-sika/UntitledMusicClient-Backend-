import { invalidateSession, SESSION_COOKIE } from '$lib/server/auth.js';
import { json } from '@sveltejs/kit';

export async function POST({ cookies }) {
    const token = cookies.get(SESSION_COOKIE);
    if (token) await invalidateSession(token);
    cookies.delete(SESSION_COOKIE, { path: '/' });
    return json({ success: true });
}