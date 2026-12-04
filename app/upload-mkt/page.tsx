import UploadFlow, { type UploadConfig } from "@/components/UploadFlow";
// Sesuaikan path dengan lokasi mkt-prototype.css
import "../mkt-prototype.css";

const cfg: UploadConfig = {
  name: "MKT",
  group: "Monitoring MKT",
  dataHref: "/",
  keyLabel: "site_id",
  secondLabel: "MKT",
  showProtected: true,
  nw: [
    ["CONTOH-013", "MKT-CONTOH-4"],
    ["CONTOH-014", "MKT-CONTOH-4"],
    ["CONTOH-015", "MKT-CONTOH-4"],
  ],
  skip: [
    { id: "CONTOH-002", second: "MKT-CONTOH-1" },
    { id: "CONTOH-004", second: "MKT-CONTOH-1" },
    { id: "CONTOH-006", second: "MKT-CONTOH-2", protected: true },
    { id: "CONTOH-009", second: "MKT-CONTOH-3" },
    { id: "CONTOH-011", second: "MKT-CONTOH-3" },
  ],
};

export default function UploadMKTPage() {
  return <UploadFlow cfg={cfg} />;
}