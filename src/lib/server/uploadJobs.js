const jobs = new Map(); // jobId -> { status: 'processing' | 'done' | 'error', url?, error? }

export function createJob(jobId) {
    jobs.set(jobId, { status: 'processing' });
}

export function completeJob(jobId, url) {
    jobs.set(jobId, { status: 'done', url });
    // clean up after a minute so the map doesn't grow forever
    setTimeout(() => jobs.delete(jobId), 60_000);
}

export function failJob(jobId, error) {
    jobs.set(jobId, { status: 'error', error });
    setTimeout(() => jobs.delete(jobId), 60_000);
}

export function getJob(jobId) {
    return jobs.get(jobId) ?? null;
}