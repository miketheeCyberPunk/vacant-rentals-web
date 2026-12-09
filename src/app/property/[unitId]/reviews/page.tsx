
import { Suspense } from "react";
import PropertyReviewsContent from "./PropertyReviewsContent";

export default function PropertyReviewsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-gray-50">
          <p className="text-lg font-semibold text-gray-600">
            Loading property reviews...
          </p>
        </main>
      }
    >
      <PropertyReviewsContent />
    </Suspense>
  );
}
