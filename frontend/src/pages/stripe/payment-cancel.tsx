import React from "react";
import Link from "next/link";

export default function PaymentCancelPage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <div className="rounded-lg border p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Payment Cancelled</h1>
        <p className="mt-2 text-sm text-gray-600">
          Your Stripe checkout session was cancelled. No charge was made.
        </p>
        <div className="mt-6">
          <Link
            href="/tenant/tenantdashboard"
            className="rounded bg-black px-4 py-2 text-sm font-medium text-white"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}