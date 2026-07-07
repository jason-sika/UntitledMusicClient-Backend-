// src/routes/api/upload/banner/+server.js
import { db } from '$lib/server/db/index.js';
import { users } from '$lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { json } from '@sveltejs/kit';
import { validateImageFile, processAndSaveImage, deleteOldFile } from '$lib/server/upload.js';
import { createJob, completeJob, failJob } from '$lib/server/uploadJobs.js';
import crypto from 'node:crypto';

const UPLOAD_DIR = '/home/sika/Documents/server/UMC/umc-server/uploads/banners';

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

    const jobId = crypto.randomUUID();
    createJob(jobId);

    // fire-and-forget: don't await, respond to the client right away
    (async () => {
        try {
            const [existing] = await db
                .select({ bannerUrl: users.bannerUrl })
                .from(users)
                .where(eq(users.id, locals.user.id));

            const filename = await processAndSaveImage(file, {
                uploadDir: UPLOAD_DIR,
                userId: locals.user.id,
                maxWidth: 1200,
                maxHeight: 400,
            });

            const publicUrl = `https://backend.umc.jasonsika.com/uploads/banners/${filename}`;

            await db.update(users)
                .set({ bannerUrl: publicUrl })
                .where(eq(users.id, locals.user.id));

            await deleteOldFile(existing?.bannerUrl, UPLOAD_DIR);

            completeJob(jobId, publicUrl);
        } catch (err) {
            console.error('Banner processing failed:', err);
            failJob(jobId, err.message || 'Processing failed');
        }
    })();

    return json({ processing: true, jobId }, { status: 202 });
}