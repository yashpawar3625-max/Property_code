import React from 'react';
import { CATEGORY_STYLES, STATUS_STYLES } from '../constants';

export function CodeBadge({ code, category, size = 'md' }) {
  const isRental = category ? category === 'Rental' : String(code || '').toUpperCase().startsWith('R');
  const sizeCls =
    size === 'lg'
      ? 'text-sm px-2.5 py-1 font-bold tracking-wider'
      : size === 'sm'
      ? 'text-[11px] px-1.5 py-0.5 font-semibold tracking-wide'
      : 'text-xs px-2 py-0.5 font-bold tracking-wide';

  return (
    <span
      className={`inline-flex items-center rounded-md border font-mono ${sizeCls} ${
        isRental
          ? 'bg-blue-950 text-blue-50 border-blue-900'
          : 'bg-slate-900 text-teal-300 border-slate-800'
      }`}
    >
      {code}
    </span>
  );
}

export function CategoryBadge({ category, size = 'sm' }) {
  const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.Sale;
  const sizeCls = size === 'md' ? 'text-xs px-2.5 py-1' : 'text-[11px] px-2 py-0.5';
  return (
    <span className={`inline-flex items-center rounded-full border font-semibold ${sizeCls} ${style}`}>
      {category}
    </span>
  );
}

export function StatusBadge({ status, size = 'sm' }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Inactive;
  const sizeCls = size === 'md' ? 'text-xs px-2.5 py-1' : 'text-[11px] px-2 py-0.5';
  const dotCls =
    status === 'Available'
      ? 'bg-emerald-500'
      : status === 'Sold'
      ? 'bg-rose-500'
      : status === 'Rented'
      ? 'bg-indigo-500'
      : 'bg-slate-400';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${sizeCls} ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotCls}`} />
      {status}
    </span>
  );
}

export function MatchScoreBadge({ score }) {
  const cls =
    score >= 85
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : score >= 65
      ? 'bg-teal-50 text-teal-800 border-teal-200'
      : 'bg-amber-50 text-amber-800 border-amber-200';
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${cls}`}>
      {score}% Match
    </span>
  );
}
