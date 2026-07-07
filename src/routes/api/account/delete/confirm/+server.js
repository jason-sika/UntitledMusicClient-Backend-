import { db } from '$lib/server/db/index.js';
import {
    users,
    sessions,
    verificationCodes,
    youtubeAccounts,
    friendships,
    notifications,
    userTags
} from '$lib/server/db/schema.js';
import { eq, or } from 'drizzle-orm';
import { verifyDeletionToken } from '$lib/server/accountDeletion.js';
import { deleteOldFile } from '$lib/server/upload.js';
import { SESSION_COOKIE } from '$lib/server/auth.js';
import { json } from '@sveltejs/kit';

const PFP_DIR = '/home/sika/Documents/server/UMC/umc-server/uploads/pfps';
const BANNER_DIR = '/home/sika/Documents/server/UMC/umc-server/uploads/banners';

export async function POST({ request, cookies }) {
    const { token } = await request.json();

    if (!token) {
        return json({ error: 'Missing token' }, { status: 400 });
    }

    const result = await verifyDeletionToken(token);
    if (!result.ok) {
        return json({ error: result.error }, { status: 400 });
    }

    const { userId } = result;

    // grab file URLs before the row is gone
    const [existing] = await db
        .select({ pfpUrl: users.pfpUrl, bannerUrl: users.bannerUrl })
        .from(users)
        .where(eq(users.id, userId));

    db.transaction((tx) => {
        tx.delete(sessions).where(eq(sessions.userId, userId)).run();
        tx.delete(verificationCodes).where(eq(verificationCodes.userId, userId)).run();
        tx.delete(youtubeAccounts).where(eq(youtubeAccounts.userId, userId)).run();
        tx.delete(friendships)
            .where(or(eq(friendships.requesterId, userId), eq(friendships.addresseeId, userId)))
            .run();
        tx.delete(notifications)
            .where(or(eq(notifications.userId, userId), eq(notifications.actorId, userId)))
            .run();
        tx.delete(userTags)
            .where(or(eq(userTags.userId, userId), eq(userTags.assignedBy, userId)))
            .run();
        tx.delete(users).where(eq(users.id, userId)).run();
    });

    // clean up files only after the DB row is confirmed gone
    await deleteOldFile(existing?.pfpUrl, PFP_DIR);
    await deleteOldFile(existing?.bannerUrl, BANNER_DIR);

    cookies.delete(SESSION_COOKIE, { path: '/' });

    return json({ success: true });
}