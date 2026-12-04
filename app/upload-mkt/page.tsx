import UploadFlow, { type UploadConfig } from "@/components/UploadFlow";
import "../mkt-prototype.css";

const cfg: UploadConfig = {
  kind: "mkt",
  endpoint: "/site-data/import",
  name: "MKT",
  group: "Monitoring MKT",
  dataHref: "/",
  keyLabel: "site_id",
  secondLabel: "MKT",
  showProtected: true,
};

export default function UploadMKTPage() {
  return <UploadFlow cfg={cfg} />;
}