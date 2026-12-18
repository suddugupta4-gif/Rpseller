import type { CustomerType } from '../types';

interface CustomerTypeBadgeProps {
  customerType: CustomerType;
  gangName?: string;
}

export function CustomerTypeBadge({
  customerType,
  gangName,
}: CustomerTypeBadgeProps) {
  if (customerType === 'gang') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap">
        <span className="px-1.5 py-0.5 rounded bg-amber-500/12 text-amber-400">
          Gang
        </span>
        {gangName ? (
          <span className="text-[#8B99A8] truncate max-w-[120px]">{gangName}</span>
        ) : null}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-500/12 text-slate-300 text-xs font-medium whitespace-nowrap">
      Civilian
    </span>
  );
}
