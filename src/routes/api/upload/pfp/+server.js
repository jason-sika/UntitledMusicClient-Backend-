// src/routes/api/upload/pfp/+server.js
import { db } from '$lib/server/db/index.js';
import { users } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { validateImageFile, processAndSaveImage, deleteOldFile } from '$lib/server/upload.js';

const UPLOAD_DIR = '/home/sika/Documents/server/UMC/umc-server/uploads/pfps';

export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');

    const validationError = validateImageFile(file);
    if (validationError) {
        return json({ error: validationError }, { status: 400 });
    }

    // fetch current pfpUrl so we can delete it after the new one is saved
    const [existing] = await db
        .select({ pfpUrl: users.pfpUrl })
        .from(users)
        .where(eq(users.id, locals.user.id));

    const filename = await processAndSaveImage(file, {
        uploadDir: UPLOAD_DIR,
        userId: locals.user.id,
        maxWidth: 256,
        maxHeight: 256,
    });

    const publicUrl = `https://backend.umc.jasonsika.com/uploads/pfps/${filename}`;

    await db.update(users)
        .set({ pfpUrl: publicUrl })
        .where(eq(users.id, locals.user.id));

    // clean up the old file only after the new one is successfully saved & recorded
    await deleteOldFile(existing?.pfpUrl, UPLOAD_DIR);

    return json({ success: true, url: publicUrl });
}