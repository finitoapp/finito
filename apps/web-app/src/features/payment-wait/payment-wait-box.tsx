import type { ReactNode } from "react"

export function PaymentBoxCard({ children }: { readonly children: ReactNode }) {
  return (
    <div
      data-testid="payment-method-box"
      className="flex aspect-square min-h-40 w-full flex-col items-center justify-center gap-4 rounded-xl border bg-card p-4"
    >
      {children}
    </div>
  )
}
