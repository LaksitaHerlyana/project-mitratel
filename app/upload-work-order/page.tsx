import UploadFlow, { type UploadConfig } from "@/components/UploadFlow";
// Sesuaikan path dengan lokasi mkt-prototype.css
import "../mkt-prototype.css";

const cfg: UploadConfig = {
  name: "Work Order",
  group: "Data Work Order",
  dataHref: "/work-order",
  keyLabel: "Site ID Tenant",
  secondLabel: "Customer Table",
  nw: [
    ["CONTOH-W-09", "Telkomsel"],
    ["CONTOH-T-04", "Telkom"],
    ["CONTOH-I-04", "Indosat"],
  ],
  skip: [
    { id: "CONTOH-W-01", second: "Telkomsel" },
    { id: "CONTOH-W-02", second: "Telkomsel" },
    { id: "CONTOH-T-01", second: "Telkom" },
    { id: "CONTOH-I-01", second: "Indosat" },
  ],
};

export default function UploadWorkOrderPage() {
  return <UploadFlow cfg={cfg} />;
}