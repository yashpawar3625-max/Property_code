import React, { useMemo, useState } from 'react';
import {
  Search,
  PlusCircle,
  Building2,
  Home,
  KeyRound,
  CheckCircle2,
  PauseCircle,
  Clock,
  ArrowRight,
  Sparkles,
  Tag,
  X,
  Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CodeBadge, StatusBadge, CategoryBadge } from '../components/Badges';
import { formatPropertyPrice, formatRelativeTime, normalizeCode } from '../utils/format';

export default function DashboardPage() {
  const {
    properties,
    stats,
    recentSearches,
    isDemo,
    dismissDemoBanner,
    navigate,
    recordRecentSearch,
    findByCode,
    notify,
  } = useApp();

  const [quickCode, setQuickCode] = useState('');

  const recentlyAdded = useMemo(() => {
    return [...properties]
      .sort((a, b) => new Date(b.dateAdded || 0) - new Date(a.dateAdded || 0))
      .slice(0, 5);
  }, [properties]);

  const recentlyUpdated = useMemo(() => {
    return [...properties]
      .sort((a, b) => new Date(b.updatedAt || b.dateAdded || 0) - new Date(a.updatedAt || a.dateAdded || 0))
      .slice(0, 5);
  }, [properties]);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const clean = normalizeCode(quickCode);
    if (!clean) {
      navigate('/search');
      return;
    }
    const found = findByCode(clean);
    if (found) {
      recordRecentSearch(found.code);
    } else {
      notify(`No property found with code "${clean}".`, 'error');
    }
    navigate(`/search?code=${encodeURIComponent(clean)}`);
  };

  const statCards = [
    {
      label: 'Total Properties',
      value: stats.total,
      icon: Building2,
      accent: 'text-slate-900 bg-slate-100',
      onClick: () => navigate('/properties'),
    },
    {
      label: 'Available for Sale',
      value: stats.availableSale,
      icon: Home,
      accent: 'text-teal-700 bg-teal-50',
      onClick: () => navigate('/properties?category=Sale&status=Available'),
    },
    {
      label: 'Available for Rent',
      value: stats.availableRent,
      icon: KeyRound,
      accent: 'text-blue-700 bg-blue-50',
      onClick: () => navigate('/properties?category=Rental&status=Available'),
    },
    {
      label: 'Properties Sold',
      value: stats.sold,
      icon: Tag,
      accent: 'text-rose-700 bg-rose-50',
      onClick: () => navigate('/properties?status=Sold'),
    },
    {
      label: 'Properties Rented',
      value: stats.rented,
      icon: CheckCircle2,
      accent: 'text-indigo-700 bg-indigo-50',
      onClick: () => navigate('/properties?status=Rented'),
    },
    {
      label: 'Inactive',
      value: stats.inactive,
      icon: PauseCircle,
      accent: 'text-slate-600 bg-slate-100',
      onClick: () => navigate('/properties?status=Inactive'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Demo data banner */}
      {isDemo && (
        <div className="rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 flex items-start sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-teal-900">
            <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong>Sample demo inventory loaded</strong> ({stats.total} properties across Sale & Rental) so you can test search and matching immediately. To start fresh from <code className="font-mono font-bold">S001</code> / <code className="font-mono font-bold">R001</code>, use{' '}
              <button
                type="button"
                onClick={() => navigate('/backup')}
                className="font-semibold underline hover:text-teal-700"
              >
                Data Backup & Restore
              </button>
              .
            </span>
          </div>
          <button
            type="button"
            onClick={dismissDemoBanner}
            className="text-teal-600 hover:text-teal-900 p-1 rounded-lg shrink-0"
            aria-label="Dismiss banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Quick Property Lookup */}
      <section className="rounded-2xl bg-slate-900 text-white p-4 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-300 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Instant Instagram Reel Lookup
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Enter a property code to assist your client
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Retrieve complete property specs, owner details, and 3 matching alternatives in seconds.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/add')}
              className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs sm:text-sm hover:bg-teal-400 transition-colors"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              Quick Add
            </button>
            <button
              type="button"
              onClick={() => navigate('/client-match')}
              className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-semibold text-xs sm:text-sm hover:bg-slate-700 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-teal-300 shrink-0" />
              Find for Client
            </button>
          </div>
        </div>

        {/* Search Input */}
        <form onSubmit={handleQuickSearch} className="mt-5 sm:mt-6 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={quickCode}
              onChange={(e) => setQuickCode(e.target.value)}
              placeholder="Enter Property Code (e.g., S001, R001)..."
              className="w-full h-12 sm:h-13 pl-11 sm:pl-12 pr-4 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 font-mono text-base font-semibold tracking-wide focus:outline-none focus:ring-3 focus:ring-teal-400/50"
              autoComplete="off"
              spellCheck="false"
            />
          </div>
          <button
            type="submit"
            className="h-12 sm:h-13 px-6 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors shrink-0 active:scale-[0.98]"
          >
            Search Code
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Recent searched pills */}
        {recentSearches.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Recent:
            </span>
            {recentSearches.slice(0, 6).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => navigate(`/search?code=${encodeURIComponent(code)}`)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 font-mono text-xs font-semibold text-teal-300 transition-colors"
              >
                {code}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Statistics Grid */}
      <section>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={card.onClick}
                className="bg-white rounded-2xl border border-slate-200 hover:border-slate-300 p-4 text-left shadow-xs hover:shadow-sm transition-all flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.accent}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
                    {card.value}
                  </div>
                  <div className="mt-1.5 text-xs font-medium text-slate-500 leading-snug">
                    {card.label}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently Added & Recently Updated */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ActivityListCard
          title="Recently Added Properties"
          subtitle="Latest listings entered into your inventory"
          items={recentlyAdded}
          timeField="dateAdded"
          onViewAll={() => navigate('/properties')}
          onSelect={(code) => navigate(`/properties/${code}`)}
          emptyAction={() => navigate('/add')}
        />
        <ActivityListCard
          title="Recently Updated Properties"
          subtitle="Properties with recent status, price, or detail edits"
          items={recentlyUpdated}
          timeField="updatedAt"
          onViewAll={() => navigate('/properties')}
          onSelect={(code) => navigate(`/properties/${code}`)}
          emptyAction={() => navigate('/add')}
        />
      </section>
    </div>
  );
}

function ActivityListCard({ title, subtitle, items, timeField, onViewAll, onSelect, emptyAction }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-semibold text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 shrink-0"
        >
          View all
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {items.length === 0 ? (
        <div className="p-8 text-center">
          <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="mt-2 text-sm font-medium text-slate-700">No properties yet</p>
          <p className="mt-1 text-xs text-slate-500">Add your first Sale or Rental property to get started.</p>
          <button
            type="button"
            onClick={emptyAction}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Add Property
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((prop) => (
            <button
              key={prop.code}
              type="button"
              onClick={() => onSelect(prop.code)}
              className="w-full px-5 py-3.5 hover:bg-slate-50/90 transition-colors flex items-center gap-3 text-left"
            >
              <div className="shrink-0">
                <CodeBadge code={prop.code} category={prop.category} size="sm" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-slate-900 truncate">{prop.title}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                  <span>{prop.details?.configuration || prop.propertyType}</span>
                  {prop.location?.locality && (
                    <>
                      <span>•</span>
                      <span className="truncate">{prop.location.locality}</span>
                    </>
                  )}
                  <span>•</span>
                  <span>{formatRelativeTime(prop[timeField] || prop.dateAdded)}</span>
                </div>
              </div>
              <div className="shrink-0 text-right space-y-1">
                <div className="text-sm font-bold text-slate-900 tabular-nums">
                  {formatPropertyPrice(prop)}
                </div>
                <div className="flex items-center justify-end gap-1">
                  <StatusBadge status={prop.status} size="sm" />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
