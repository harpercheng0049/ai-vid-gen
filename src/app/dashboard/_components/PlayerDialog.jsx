"use client";
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction, AlertDialogFooter } from "@/components/ui/alert-dialog";
import { Player } from "@remotion/player";
import RemotionVideo from "./RemotionVideo";
import { Download, Trash2 } from "lucide-react";
import s from "@/app/studio.module.css";
import { api } from "@/lib/api";
import { FPS, WIDTH, HEIGHT, getDurationFrames } from "@/lib/video-contract.mjs";
import { canExportVideo, exportVideo } from "@/lib/export-video.mjs";

export default function PlayerDialog({ playVideo, videoId, onClose, onDeleted }) {
  const [open, setOpen] = useState(false);
  const [video, setVideo] = useState(null);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const exportController = useRef(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const deleteLock = useRef(false);
  const playerRef = useRef(null);
  useEffect(() => {
    setOpen(!!playVideo);
    if (!playVideo || !videoId) return;
    exportController.current?.abort();
    setVideo(null); setError(""); setConfirmDelete(false); setDeleteError("");
    const controller = new AbortController();
    api(`/api/videos/${videoId}`, { signal: controller.signal }).then(setVideo)
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => { controller.abort(); exportController.current?.abort(); };
  }, [playVideo, videoId]);
  const close = () => { if (deleteLock.current) return; exportController.current?.abort(); setConfirmDelete(false); setOpen(false); onClose?.(); };
  async function removeVideo(event) {
    event.preventDefault();
    if (deleteLock.current || !video || exportController.current) return;
    deleteLock.current = true; setDeleting(true); setDeleteError("");
    try {
      const result = await api(`/api/videos/${video.id}`, { method: "DELETE" });
      setConfirmDelete(false); setOpen(false); onClose?.(); onDeleted?.(result);
    } catch (error) { setDeleteError(error.message); }
    finally { deleteLock.current = false; setDeleting(false); }
  }
  async function download() {
    if (exportController.current || deleteLock.current || confirmDelete) return;
    const controller = new AbortController();
    exportController.current = controller;
    setExporting(true); setProgress(0); setError("");
    try {
      const blob = await exportVideo(video, RemotionVideo, { signal: controller.signal, onProgress: setProgress });
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = "ai-video.mp4";
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      if (!controller.signal.aborted) setError(error.message || "Export failed. Please try again.");
    } finally { exportController.current = null; setExporting(false); }
  }
  return <><Dialog open={open} onOpenChange={value => { if (!value) close(); }}>
    <DialogContent className={s.dialog}>
      <DialogHeader><p className={s.eyebrow}>The screening room</p><DialogTitle>Your story, brought to life.</DialogTitle><DialogDescription>Preview your film. Keep it as an MP4.</DialogDescription></DialogHeader>
      {error && <p role="alert" className={s.error}>{error}</p>}
      {!video && !error && <p role="status" className={s.loading}>Preparing your screening…</p>}
      {video && !exporting && <div className={s.player}><Player ref={playerRef} component={RemotionVideo} durationInFrames={getDurationFrames(video)}
        compositionWidth={WIDTH} compositionHeight={HEIGHT} fps={FPS} controls inputProps={video}
        style={{ width: "min(100%, 270px, 34vh)", aspectRatio: "9/16" }} /></div>}
      <div className={s.dialogActions}><button className={s.secondary} onClick={close} disabled={deleting}>Back to studio</button>
        {video?.exportPath ? <a className={s.primary} href={video.exportPath} download="ai-video.mp4"><Download aria-hidden="true" />Download MP4</a> :
          video && canExportVideo(video) && <button className={s.primary} onClick={download} disabled={exporting || deleting}>
            <Download aria-hidden="true" />{exporting ? `Exporting ${progress}%` : "Download MP4"}</button>}
        {video && <button type="button" className={`${s.secondary} ${s.deleteFilm}`} disabled={exporting || deleting}
          onClick={() => { playerRef.current?.pause(); setDeleteError(""); setConfirmDelete(true); }}><Trash2 aria-hidden="true" />Delete</button>}
      </div>
      {exporting && <p role="status" className={s.muted}>Exporting on your device: {progress}%. Keep this window open. Closing it cancels the export.</p>}
      {video && !video.exportPath && <p className={s.muted}>{canExportVideo(video)
        ? "MP4 is exported on your device when you download. Use an up-to-date desktop Chrome or Edge."
        : "This older film can be previewed, but its external media is not available for browser export."}</p>}
    </DialogContent>
  </Dialog>
    <AlertDialog open={confirmDelete} onOpenChange={value => { if (!deleteLock.current) setConfirmDelete(value); }}>
      <AlertDialogContent className={`${s.dialog} ${s.deleteDialog}`}>
        <AlertDialogTitle>Delete film {String(video?.id ?? "").padStart(2, "0")}?</AlertDialogTitle>
        <AlertDialogDescription className={s.muted}>This permanently removes the film from your collection. It cannot be undone and credits will not be refunded. Copies you already downloaded are kept.</AlertDialogDescription>
        {deleteError && <p role="alert" className={s.error}>{deleteError}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel className={s.secondary} disabled={deleting}>Keep film</AlertDialogCancel>
          <AlertDialogAction className={`${s.primary} ${s.danger}`} disabled={deleting} onClick={removeVideo}>{deleting ? "Deleting…" : "Delete film"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}
