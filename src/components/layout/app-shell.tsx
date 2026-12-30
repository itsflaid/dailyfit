"use client";

import { useSession, signOut } from "next-auth/react";
import { useEffect, type ReactNode } from "react";
import { Flame } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { MobileTopbar } from "./MobileTopbar";
import { MobileBottomNav } from "./MobileBottomNav";
import { TimerAudioProvider } from "./TimerAudioProvider";

export function AppShell({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  // Navigasi penuh supaya cache query milik akun sebelumnya ikut terbuang.
  const handleSignOut = () => signOut({ redirectTo: "/login" });

  const userKey = session?.user?.email ?? session?.user?.name ?? "guest";

  const initials = session?.user?.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() ?? "U";

  // Sesi dicabut dari perangkat lain (mis. kata sandi diganti).
  useEffect(() => {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (status === "unauthenticated" && navigator.onLine) window.location.assign("/login");
  }, [status]);

  // update() juga memicu "loading"; layar penuh hanya untuk saat sesi belum ada.
  if (status === "loading" && !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-off">
        <div className="flex items-center gap-2 text-gray-500">
          <Flame className="h-5 w-5 animate-pulse" style={{ color: "#C41230" }} />
          <span>Memuat...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-off">
      <Sidebar session={session} handleSignOut={handleSignOut} />

      <div className="flex-1 flex flex-col min-w-0">
        <MobileTopbar initials={initials} handleSignOut={handleSignOut} />

        <main className="flex-1 pb-28 md:pb-0">
          <div className="mx-auto w-full max-w-6xl p-4 md:p-8">
            <TimerAudioProvider userKey={userKey}>
              {children}
            </TimerAudioProvider>
          </div>
        </main>

        <MobileBottomNav />
      </div>
    </div>
  );
}