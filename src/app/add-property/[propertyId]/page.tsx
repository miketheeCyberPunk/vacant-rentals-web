
import { Suspense } from "react";
import EditPropertyContent from "./EditPropertyContent";

export default function EditPropertyPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-100">
          <p className="font-semibold text-slate-600">
            Loading property details...
          </p>
        </main>
      }
    >
      <EditPropertyContent />
    </Suspense>
  );
}
