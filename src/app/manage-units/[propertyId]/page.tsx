
import { Suspense } from "react";
import ManageUnitsContent from "./ManageUnitsContent";

export default function ManageUnitsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-100">
          <p className="text-lg font-semibold text-slate-600">
            Loading property management...
          </p>
        </main>
      }
    >
      <ManageUnitsContent />
    </Suspense>
  );
}
