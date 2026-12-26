import { cn } from "@/lib/utils";

const METHODS = [
  "VISA",
  "Mastercard",
  "AMEX",
  "Apple Pay",
  "Google Pay",
] as const;

export function UsPaymentMethods({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-1.5",
        className,
      )}
      aria-label="Accepted payment methods: Visa, Mastercard, American Express, Apple Pay, Google Pay"
    >
      {METHODS.map((label) => (
        <span
          key={label}
          className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] sm:text-[11px] font-bold tracking-tight text-slate-700 shadow-2xs"
        >
          {label}
        </span>
      ))}
    </div>
  );
}
