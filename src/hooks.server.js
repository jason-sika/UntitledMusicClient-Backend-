import { validateSession, SESSION_COOKIE } from '$lib/server/auth.js';

const ALLOWED_ORIGINS = [
	'https://umc.jasonsika.com',
	'http://192.168.0.50:5173',
	'http://192.168.0.50:5174',
	'http://localhost:5173',
	'http://localhost:5174'
];

export async function handle({ event, resolve }) {
	const origin = event.request.headers.get('origin');
	const isAllowed =
		ALLOWED_ORIGINS.includes(origin) ||
		(origin && /^http:\/\/localhost:\d+$/.test(origin));

	const token = event.cookies.get(SESSION_COOKIE);
	event.locals.user = await validateSession(token);

	if (event.request.method === 'OPTIONS') {
		return new Response(null, {
			headers: {
				'Access-Control-Allow-Origin': isAllowed ? origin : '',
				'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
				'Access-Control-Allow-Headers': 'Content-Type',
				'Access-Control-Allow-Credentials': 'true'
			}
		});
	}

	const response = await resolve(event);
	if (isAllowed) {
		response.headers.set('Access-Control-Allow-Origin', origin);
		response.headers.set('Access-Control-Allow-Credentials', 'true');
	}
	return response;
}