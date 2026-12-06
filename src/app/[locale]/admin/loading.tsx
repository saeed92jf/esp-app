import { ModuleContentSkeleton } from "@/components/layout/module-sidebar-toggle";

export default function AdminRouteLoading() {
  return (
    <div className="w-full max-w-[1600px] mx-auto px-2 sm:px-4 py-3 flex-1 min-h-0">
      <ModuleContentSkeleton />
    </div>
  );
}
