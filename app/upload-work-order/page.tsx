import UploadFlow, { type UploadConfig } from "@/components/UploadFlow";
import "../mkt-prototype.css";

const cfg: UploadConfig = {
  kind: "wo",
  endpoint: "/data-wo/import",
  name: "Work Order",
  group: "Data Work Order",
  dataHref: "/work-order",
  keyLabel: "Site ID Tenant",
  secondLabel: "Customer Table",
};

export default function UploadWorkOrderPage() {
  return <UploadFlow cfg={cfg} />;
}