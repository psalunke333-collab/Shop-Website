import type { Metadata } from "next";
import { PageHead } from "@/components/admin/ui";
import BulkUpload from "@/components/admin/BulkUpload";

export const metadata: Metadata = { title: "Bulk Upload" };

export default function BulkUploadPage() {
  return (
    <div>
      <PageHead title="Bulk Upload (Excel / CSV)" sub="Add or update many products at once. The file is checked first, and only products without mistakes are imported." />
      <BulkUpload />
    </div>
  );
}
