import { cn } from "@/lib/utils";

export function DodoLogo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "store-dodo-logo-sm inline-flex items-center gap-1.5",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
        focusable="false"
        className="size-4 shrink-0"
      >
        <rect width="24" height="24" rx="6" fill="#0F172A" />
        <path
          fill="#FC7B02"
          d="M7.5 6.5h4.8c3.2 0 5.4 2.2 5.4 5.5s-2.2 5.5-5.4 5.5H7.5V6.5Zm2.8 2.4v6.2h1.9c1.7 0 2.7-1.1 2.7-3.1s-1-3.1-2.7-3.1h-1.9Z"
        />
      </svg>
      <span className="font-semibold tracking-tight text-[#0F172A]">
        Dodo Payments
      </span>
    </span>
  );
}
