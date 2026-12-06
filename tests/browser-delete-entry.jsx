import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import VideoList from "../src/app/dashboard/_components/VideoList";

const fixture = { id: 1, script: [{ ContentText: "Test" }], captions: [], imageList: [], durationSeconds: 1 };
function Collection() {
  const [videos, setVideos] = useState([fixture]);
  return <><p data-count>{videos.length} films</p><VideoList videoList={videos}
    onDeleted={({ id }) => setVideos(current => current.filter(video => video.id !== id))} /></>;
}

window.runDeleteUiSmoke = async () => {
  const host = document.createElement("div"); document.body.appendChild(host);
  const root = createRoot(host);
  const originalFetch = window.fetch;
  let requests = 0, finishDelete;
  window.fetch = async (url, options) => {
    if (url === "/api/videos/1" && !options.method) return Response.json({ result: fixture });
    if (url !== "/api/videos/1" || options.method !== "DELETE") throw new Error("Unexpected request");
    requests++;
    if (requests === 1) return Response.json({ error: "Test deletion failure" }, { status: 500 });
    return new Promise(resolve => { finishDelete = () => resolve(Response.json({ result: { id: 1, cleanupPending: false } })); });
  };
  const waitFor = async predicate => {
    const end = Date.now() + 5000;
    while (Date.now() < end) { if (predicate()) return; await new Promise(resolve => setTimeout(resolve, 20)); }
    throw new Error("Timed out waiting for deletion UI");
  };
  const button = label => [...document.querySelectorAll("button")].find(element => element.textContent === label);
  const openDelete = () => button("Delete").click();
  const check = (value, message) => { if (!value) throw new Error(message); };
  try {
    root.render(<Collection />);
    await waitFor(() => document.querySelector('[aria-label="Play film 1"]'));
    check(!button("Delete"), "Delete must not appear on the collection card");
    document.querySelector('[aria-label="Play film 1"]').click();
    await waitFor(() => button("Delete"));
    check(button("Delete").closest('[role="dialog"]'), "Delete must be inside the player modal");
    openDelete(); await waitFor(() => button("Keep film")); button("Keep film").click();
    await waitFor(() => !document.querySelector('[role="alertdialog"]'));
    check(requests === 0, "Cancel must not send a deletion request");
    check(document.querySelector('[role="dialog"]'), "Cancel must return to the player");
    openDelete(); await waitFor(() => button("Delete film")); button("Delete film").click();
    await waitFor(() => document.querySelector('[role="alert"]'));
    check(document.querySelector('[data-count]').textContent === "1 films", "Failure must preserve the collection");
    check(document.querySelector('[role="alertdialog"]'), "Failure must keep confirmation open for retry");
    button("Delete film").click();
    await waitFor(() => button("Deleting…"));
    check(button("Deleting…").disabled && button("Keep film").disabled, "Pending deletion must disable controls");
    button("Deleting…").click();
    check(requests === 2, "Repeated clicks must not send duplicate requests");
    finishDelete();
    await waitFor(() => !document.querySelector('[role="alertdialog"]'));
    check(document.querySelector('[data-count]').textContent === "0 films", "Success must update collection count");
    check(!document.querySelector('[aria-label="Play film 1"]'), "Success must remove the card");
    check(!document.querySelector('[role="dialog"]'), "Success must close the player");
    return { deleteInsideModal: true, cancelReturnsToPlayer: true, failureAndRetry: true, duplicateClickGuard: true, removedCard: true, updatedCount: true };
  } finally { root.unmount(); host.remove(); window.fetch = originalFetch; }
};
