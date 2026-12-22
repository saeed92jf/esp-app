import React from "react";
import { TenderIndentsListView } from "@/modules/tenders/components/TenderIndentsListView";

export default function InProgressIndentsPage() {
  return <TenderIndentsListView mode="draft" />;
}
