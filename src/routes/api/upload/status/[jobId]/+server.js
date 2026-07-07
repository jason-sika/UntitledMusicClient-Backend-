// src/routes/api/upload/status/[jobId]/+server.js
import { getJob } from '$lib/server/uploadJobs.js';
import { json } from '@sveltejs/kit';

export async function GET({ params, locals }) {
    if (!locals.user) {
        return json({ error: 'Not authenticated' }, { status: 401 });
    }

    const job = getJob(params.jobId);
    if (!job) {
        return json({ error: 'Job not found or expired' }, { status: 404 });
    }

    return json(job);
}