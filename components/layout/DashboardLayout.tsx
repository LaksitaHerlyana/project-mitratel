"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import Sidebar from "./Sidebar";
import AuthGuard from "@/components/AuthGuard";

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
  }, []);

  return (
    <AuthGuard>
      <div className="theme-shell dark min-h-screen">
        <div className="grid min-h-screen grid-cols-1 min-[761px]:grid-cols-[256px_minmax(0,1fr)]">
          <Sidebar />

          <main className="min-w-0 px-3 pb-10 pt-1.5 min-[761px]:px-6 min-[761px]:pb-14 min-[761px]:pt-3">
            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}