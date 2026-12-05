"use client";
import { useEffect, useState } from "react";
import Header from "./_components/Header";
import SideNav from "./_components/SideNav";
import { UserDetailContext } from "../_context/UserDetailContext";
import { useUser } from "@clerk/nextjs";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Menu } from "lucide-react";
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import s from "@/app/studio.module.css";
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
  return <UserDetailContext.Provider value={{ userDetail, setUserDetail }}>
    <div className={s.shell}>
      <Header menuTrigger={<Dialog open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <DialogTrigger asChild><button className={s.mobileToggle} aria-label="Open navigation"><Menu /></button></DialogTrigger>
        <DialogContent className={`${s.dialog} ${s.mobileDialog}`}>
          <DialogTitle>Your studio</DialogTitle><DialogDescription>Choose where to go next.</DialogDescription>
          <SideNav onLinkClick={() => setIsMenuOpen(false)} />
        </DialogContent>
      </Dialog>} />
      <aside className={s.sidebar}><SideNav /></aside>
      <main className={s.main}>{children}</main>
    </div>
  </UserDetailContext.Provider>;
}
