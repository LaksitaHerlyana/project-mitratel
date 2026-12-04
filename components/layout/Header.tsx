
"use client";

import { usePathname } from "next/navigation";

export default function Header() {
  const pathname = usePathname();

  const pageTitles: Record<string, string> = {
    "/": "Monitoring MKT",
    "/upload": "Upload Excel",
  };

  const title = pageTitles[pathname] || "Monitoring Order";

  return (
    <header className="flex h-[76px] items-center justify-between border-b border-[#fecaca] bg-white px-8">
      <div>
        <p className="text-xs text-[#991b1b]">
          Monitoring Order / {title}
        </p>

        <h1 className="mt-1 text-xl font-bold text-[#991b1b]">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold text-[#991b1b]">
            Pengguna
          </p>
          <p className="text-xs text-[#991b1b]">
            Monitoring System
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 font-bold text-red-600">
          U
        </div>
      </div>
    </header>
  );
}
