"use client";
import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import EmptyState from "./_components/EmptyState";
import Link from "next/link";
import { api } from "@/lib/api";
import { useUser } from "@clerk/nextjs";
import VideoList from "./_components/VideoList";

export default function Dashboard() {
  const [videoList, setVideoList] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const { user } = useUser();

  useEffect(() => {
    if (!user?.id) return;
    const controller = new AbortController();
    api("/api/videos", { signal: controller.signal }).then(setVideoList)
      .catch(error => { if (!controller.signal.aborted) setError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [user?.id]);

  return (
    <div className="p-10 mt-5 md:mt-10">
      <div className="flex flex-col-reverse md:flex-row justify-between items-center">
        <h2 className="font-medium text-3xl md:text-4xl">Dashboard</h2>

        <Link href={"/dashboard/create-new"}>
          <Button className="cursor-pointer bg-indigo-500 hover:bg-indigo-600 text-white mb-4 md:mb-0">
            + Create New
          </Button>
        </Link>
      </div>

      {/* Empty State */}
      {loading && <p role="status">Loading your videos…</p>}
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {!loading && !error && videoList?.length == 0 && (
        <div>
          <EmptyState />
        </div>
      )}

      {/* List of Videos */}
      <VideoList videoList={videoList} />
    </div>
  );
}
