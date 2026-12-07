import { AdminTabSkeleton } from "@/modules/admin/components/AdminTabSkeleton";

export default function AdminRouteLoading() {
  return (
    <div className="w-full max-w-[1680px] mx-auto px-2 sm:px-4 py-3 flex-1 min-h-0">
      <AdminTabSkeleton />
    </div>
  );
}
