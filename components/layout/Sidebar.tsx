"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getUser, clearAuth, canWrite } from "@/lib/auth";
import type { AuthUser } from "@/lib/types";

function TableIcon() {
  return (
    <svg
      className="h-4 w-4 flex-none"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18M9 4v16" />
    </svg>
  );
}

function ChevIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`h-4 w-4 flex-none transition-transform duration-[180ms] ${
        open ? "-rotate-90" : "rotate-0"
      }`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const isMKTActive = pathname === "/";
  const isUploadMKT = pathname.startsWith("/upload-mkt");
  const isWOActive = pathname === "/work-order";
  const isUploadWO = pathname.startsWith("/upload-work-order");

  const [openMKT, setOpenMKT] = useState(true);
  const [openWO, setOpenWO] = useState(true);

  const [user, setUser] = useState<AuthUser | null>(null);
  useEffect(() => {
    setUser(getUser());
  }, []);
  const writable = canWrite(user?.role);

  function logout() {
    clearAuth();
    router.replace("/login");
  }

  const linkBase =
    "flex min-w-0 flex-1 items-center gap-[10px] rounded-[12px] px-[12px] text-[14px] transition-colors duration-150";

  const inactive = "text-white/70 hover:bg-white/[0.08] hover:text-white";

  const active =
    "bg-[linear-gradient(90deg,rgba(211,35,42,0.38),rgba(211,35,42,0.14))] font-semibold text-white shadow-[inset_3px_0_0_#dc343b]";

  const chevBtn =
    "grid h-[40px] w-[32px] flex-none cursor-pointer place-items-center rounded-[12px] border-0 bg-transparent text-white/70 transition-colors hover:bg-white/[0.08] hover:text-white max-[760px]:hidden";

  const subWrap = (open: boolean) =>
    `ml-[22px] mb-[4px] mt-[2px] border-l border-white/[0.14] pl-[10px] ${
      open ? "block" : "hidden"
    } max-[760px]:m-0 max-[760px]:flex max-[760px]:border-0 max-[760px]:p-0`;

  const subLink =
    "flex h-[36px] items-center rounded-[12px] px-[12px] text-[14px] transition-colors duration-150";

  return (
    <div
      role="navigation"
      aria-label="Navigasi utama"
      className="relative isolate flex flex-col overflow-hidden rounded-[22px] border border-white/[0.12] px-[12px] pb-[12px] pt-[20px] text-white shadow-[0_14px_36px_rgba(0,0,0,0.4),0_2px_6px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.13)] max-[760px]:m-[10px] max-[760px]:p-[12px] min-[761px]:sticky min-[761px]:top-[12px] min-[761px]:my-[12px] min-[761px]:ml-[12px] min-[761px]:h-[calc(100dvh-24px)] min-[761px]:self-start"
      style={{
        fontFamily: '"IBM Plex Sans","Segoe UI",system-ui,sans-serif',
        fontSize: 14,
        lineHeight: 1.5,
        background:
          "radial-gradient(240px 200px at 0 100%, rgba(211,35,42,.28), transparent 70%), linear-gradient(118deg, rgba(255,255,255,.10), transparent 34%), linear-gradient(165deg, rgba(26,29,37,.86), rgba(12,14,18,.8))",
        backdropFilter: "blur(22px) saturate(1.6)",
        WebkitBackdropFilter: "blur(22px) saturate(1.6)",
      }}
    >
      {/* Brand */}
      <div className="flex shrink-0 items-center gap-[10px] px-[10px] pb-[18px] pt-[2px] max-[760px]:pb-[8px]">
        <div className="h-[30px] w-[4px] shrink-0 rounded-[2px] bg-[#dc343b] shadow-[0_0_12px_rgba(211,35,42,0.5)]" />
        <div className="text-[15px] font-semibold leading-[1.3] text-white">
          Monitoring Order
          <small className="block text-[12px] font-normal text-white/70">
            Telkomsel – Mitratel
          </small>
        </div>
      </div>

      {/* Menu */}
      <div className="flex min-h-0 flex-1 flex-col gap-[2px] overflow-y-auto max-[760px]:flex-none max-[760px]:flex-row max-[760px]:flex-wrap max-[760px]:gap-x-2 max-[760px]:overflow-visible">
        {/* Monitoring MKT */}
        <div className="max-[760px]:flex max-[760px]:flex-wrap max-[760px]:items-center">
          <div className="flex items-center gap-[2px]">
            <Link
              href="/"
              className={`${linkBase} h-[40px] ${isMKTActive ? active : inactive}`}
            >
              <TableIcon />
              Monitoring MKT
            </Link>
            <button
              type="button"
              onClick={() => setOpenMKT(!openMKT)}
              aria-label="Tampilkan atau sembunyikan submenu Monitoring MKT"
              aria-expanded={openMKT}
              className={chevBtn}
            >
              <ChevIcon open={openMKT} />
            </button>
          </div>

          {writable && (
            <div className={subWrap(openMKT)}>
              <Link
                href="/upload-mkt"
                className={`${subLink} ${isUploadMKT ? active : inactive}`}
              >
                Upload
              </Link>
            </div>
          )}
        </div>

        {/* Data Work Order */}
        <div className="max-[760px]:flex max-[760px]:flex-wrap max-[760px]:items-center">
          <div className="flex items-center gap-[2px]">
            <Link
              href="/work-order"
              className={`${linkBase} h-[40px] ${isWOActive ? active : inactive}`}
            >
              <TableIcon />
              Data Work Order
            </Link>
            <button
              type="button"
              onClick={() => setOpenWO(!openWO)}
              aria-label="Tampilkan atau sembunyikan submenu Data Work Order"
              aria-expanded={openWO}
              className={chevBtn}
            >
              <ChevIcon open={openWO} />
            </button>
          </div>

          {writable && (
            <div className={subWrap(openWO)}>
              <Link
                href="/upload-work-order"
                className={`${subLink} ${isUploadWO ? active : inactive}`}
              >
                Upload
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* User dan tombol keluar */}
      {user && (
        <div className="mt-2 flex shrink-0 items-center gap-[10px] border-t border-white/[0.12] px-[6px] pt-[12px]">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-white">
              {user.fullName}
            </div>
            <div className="text-[12px] text-white/70">{user.role}</div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="h-[34px] rounded-[10px] border border-white/[0.12] bg-transparent px-[12px] text-[13px] text-white/80 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            Keluar
          </button>
        </div>
      )}
    </div>
  );
}