import React from 'react';
import { Building2, Home, Landmark, Store, Warehouse, Trees } from 'lucide-react';

export default function PropertyPlaceholder({ propertyType = '', className = 'w-full h-full' }) {
  const t = String(propertyType).toLowerCase();
  let Icon = Home;
  if (t.includes('flat') || t.includes('apartment')) Icon = Building2;
  else if (t.includes('office') || t.includes('shop') || t.includes('showroom')) Icon = Store;
  else if (t.includes('warehouse') || t.includes('industrial')) Icon = Warehouse;
  else if (t.includes('plot')) Icon = Trees;
  else if (t.includes('villa') || t.includes('bungalow')) Icon = Landmark;

  return (
    <div
      className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200/80 text-slate-400 select-none ${className}`}
    >
      <Icon className="w-9 h-9 stroke-[1.5]" />
      <span className="mt-1.5 text-[11px] font-medium text-slate-500">
        {propertyType || 'No Photo'}
      </span>
    </div>
  );
}
