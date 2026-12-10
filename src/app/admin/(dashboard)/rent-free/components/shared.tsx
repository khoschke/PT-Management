import type { RentFreeBalance, RentFreeStatus } from "@/lib/rentFree";

export const card =
  "rounded-2xl border border-black/5 bg-surface p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]";

const PILL: Record<RentFreeStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  approved: "bg-green-100 text-green-800",
  declined: "bg-fill text-secondary-label",
  cancelled: "bg-fill text-secondary-label",
};

export function StatusPill({
  status,
  label,
}: {
  status: RentFreeStatus;
  label: string;
}) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${PILL[status]}`}
    >
      {label}
    </span>
  );
}

export function BalanceTiles({ balance }: { balance: RentFreeBalance }) {
  const tiles: [string, number][] = [
    ["Left to ask for", balance.left],
    ["Used", balance.used],
    ["Booked", balance.booked],
    ["Waiting", balance.pending],
  ];
  return (
    <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tiles.map(([label, n], i) => (
        <div
          key={label}
          className={`rounded-2xl px-4 py-3 ${i === 0 ? "bg-foreground text-white" : "bg-fill text-foreground"}`}
        >
          <dt
            className={`text-xs ${i === 0 ? "text-white/80" : "text-secondary-label"}`}
          >
            {label}
          </dt>
          <dd className="mt-0.5 text-2xl font-semibold tabular-nums">
            {n}
            {i === 0 && (
              <span className="text-sm font-medium text-white/80">
                {" "}
                of {balance.allowance}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
