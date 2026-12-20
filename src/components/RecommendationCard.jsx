import React from 'react';
import { MapPin, Maximize2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { CodeBadge, MatchScoreBadge } from './Badges';
import PropertyPlaceholder from './PropertyPlaceholder';
import { formatPropertyPrice, getAreaLabel, normalizeImageUrl } from '../utils/format';

export default function RecommendationCard({ match, onOpen }) {
  const { property, score, reasons = [] } = match;
  const coverPhoto = normalizeImageUrl(property.media?.photos?.[0]?.url);

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 hover:border-teal-300 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col">
      {/* Image header */}
      <div className="relative h-36 bg-slate-100 overflow-hidden shrink-0">
        {coverPhoto ? (
          <img
            src={coverPhoto}
            alt={property.title}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <PropertyPlaceholder propertyType={property.propertyType} />
        )}
        <div className="absolute top-2.5 left-2.5">
          <CodeBadge code={property.code} category={property.category} />
        </div>
        <div className="absolute top-2.5 right-2.5">
          <MatchScoreBadge score={score} />
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 truncate">
              {property.propertyType}
            </p>
            <h4 className="mt-0.5 text-sm font-bold text-slate-900 line-clamp-1">
              {property.title}
            </h4>
          </div>
        </div>

        <div className="mt-2.5 text-lg font-extrabold text-slate-900 tabular-nums">
          {formatPropertyPrice(property)}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
          {property.details?.configuration && (
            <span className="font-semibold text-slate-800">{property.details.configuration}</span>
          )}
          <span className="inline-flex items-center gap-1">
            <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
            {getAreaLabel(property)}
          </span>
          <span className="inline-flex items-center gap-1 truncate max-w-full">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{property.location?.locality || property.location?.area || property.location?.city || '—'}</span>
          </span>
        </div>

        {reasons.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
            {reasons.slice(0, 3).map((r, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-50 text-slate-700 border border-slate-200/80"
              >
                <CheckCircle2 className="w-3 h-3 text-teal-600 shrink-0" />
                {r}
              </span>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => onOpen(property.code)}
          className="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-teal-700 transition-colors"
        >
          View Property Details
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
