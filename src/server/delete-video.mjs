export async function deleteVideo(userId, id, { repository, storage }) {
  // Commit removal and revoke media access before best-effort physical cleanup.
  const video = await repository.deleteVideo(userId, id);
  let cleanupPending = false;
  if (video.jobId) {
    try { await storage.deleteJob(video.jobId); }
    catch { cleanupPending = true; }
  }
  return { id: video.id, cleanupPending };
}
