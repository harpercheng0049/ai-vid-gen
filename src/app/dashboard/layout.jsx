"use client";
import React, { useEffect, useState } from "react";
import Header from "./_components/Header";
import SideNav from "./_components/SideNav";
import { UserDetailContext } from "../_context/UserDetailContext";
import { useUser } from "@clerk/nextjs";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Menu, X } from "lucide-react";

export default function DashboardLayout({ children }) {
  const [userDetail, setUserDetail] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user } = useUser();

  useEffect(() => {
    if (!user?.id) return;
    const controller = new AbortController();
    api("/api/account", { signal: controller.signal }).then(setUserDetail).catch(error => {
      if (!controller.signal.aborted) toast.error(error.message);
    });
    return () => controller.abort();
  }, [user?.id]);

  return (
    <UserDetailContext.Provider value={{ userDetail, setUserDetail }}>
        <div>
          <div className="hidden md:block h-screen bg-white fixed mt-[65px] w-64">
            <SideNav />
          </div>

          <div className="md:hidden fixed top-20 left-4 z-50">
            <button onClick={() => setIsMenuOpen(true)}>
              <Menu className="size-8 text-gray-700" />
            </button>
          </div>

          {isMenuOpen && (
            <div className="md:hidden fixed top-20 right-5 inset-0 z-50 bg-white">
              <div className="flex justify-end">
                <button onClick={() => setIsMenuOpen(false)}>
                  <X className="size-8 text-gray-600" />
                </button>
              </div>
              <SideNav onLinkClick={() => setIsMenuOpen(false)} />
            </div>
          )}

          <div>
            <Header />
            <div className="md:ml-64 p-10">{children}</div>
          </div>
        </div>
    </UserDetailContext.Provider>
  );
}
