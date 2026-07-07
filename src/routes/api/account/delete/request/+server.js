import { createDeletionToken } from '$lib/server/accountDeletion.js';
import { sendAccountDeletionEmail } from '$lib/server/email.js';
import { json } from '@sveltejs/kit';

export async function POST({ locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const deletionToken = await createDeletionToken(locals.user.id);
    await sendAccountDeletionEmail(locals.user.email, deletionToken);

    return json({ success: true });
}