
import { Suspense } from "react";
import PropertyDetailsContent from "./PropertyDetailsContent";

export default function PropertyDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-gray-50">
          <p className="text-lg font-semibold text-gray-600">
            Loading house details...
          </p>
        </main>
      }
    >
      <PropertyDetailsContent />
    </Suspense>
  );
}
