import React, { useMemo, useState } from 'react';
import { Sparkles, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CONFIGURATIONS,
  FURNISHING_OPTIONS,
  PROPERTY_TYPES,
} from '../constants';
import { matchPropertiesToClientRequirements } from '../services/matching';
import RecommendationCard from '../components/RecommendationCard';
import { formatCurrency } from '../utils/format';

const EMPTY_REQ = {
  category: 'Sale',
  propertyType: '',
  location: '',
  minBudget: '',
  maxBudget: '',
  configuration: '',
  minArea: '',
  maxArea: '',
  furnishing: '',
  parking: '',
};

export default function ClientMatchPage() {
  const { properties, knownLocalities, settings, navigate } = useApp();
  const [req, setReq] = useState(EMPTY_REQ);

  const results = useMemo(() => {
    return matchPropertiesToClientRequirements(req, properties, {
      nearbyClusters: settings.nearbyClusters,
    });
  }, [req, properties, settings.nearbyClusters]);

  const setField = (key, value) => setReq((prev) => ({ ...prev, [key]: value }));

  const resetForm = () => setReq({ ...EMPTY_REQ, category: req.category });

  const activeFilterCount = Object.entries(req).filter(
    ([k, v]) => k !== 'category' && String(v).trim() !== ''
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
            <Sparkles className="w-3.5 h-3.5" />
            Client Requirement Search
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 tracking-tight">
            Find Properties for Client
          </h1>
          <p className="text-sm text-slate-500">
            No Instagram code? Enter the client&apos;s requirements below to rank available matches instantly.
          </p>
        </div>

        <button
          type="button"
          onClick={resetForm}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Filters
        </button>
      </div>

      {/* Requirement Filter Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-500" />
            <h2 className="text-sm font-bold text-slate-900">Client Requirements</h2>
            {activeFilterCount > 0 && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                {activeFilterCount} active
              </span>
            )}
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            {['Sale', 'Rental'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setField('category', cat)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  req.category === cat
                    ? cat === 'Sale'
                      ? 'bg-slate-900 text-teal-300 shadow-xs'
                      : 'bg-blue-950 text-blue-100 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'Sale' ? 'Buy / Sale' : 'Rent / Rental'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <FilterField label="Property Type">
            <select
              value={req.propertyType}
              onChange={(e) => setField('propertyType', e.target.value)}
              className={selectCls}
            >
              <option value="">Any Type</option>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label="Preferred Location">
            <input
              type="text"
              list="known-localities-list"
              value={req.location}
              onChange={(e) => setField('location', e.target.value)}
              placeholder="e.g., Gangapur Road"
              className={selectCls}
            />
            <datalist id="known-localities-list">
              {knownLocalities.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </FilterField>

          <FilterField label="Configuration">
            <select
              value={req.configuration}
              onChange={(e) => setField('configuration', e.target.value)}
              className={selectCls}
            >
              <option value="">Any Configuration</option>
              {CONFIGURATIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label="Furnishing Preference">
            <select
              value={req.furnishing}
              onChange={(e) => setField('furnishing', e.target.value)}
              className={selectCls}
            >
              <option value="">Any Furnishing</option>
              {FURNISHING_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label={req.category === 'Sale' ? 'Min Budget (₹)' : 'Min Rent (₹/mo)'}>
            <input
              type="number"
              min="0"
              value={req.minBudget}
              onChange={(e) => setField('minBudget', e.target.value)}
              placeholder={req.category === 'Sale' ? 'e.g., 7000000' : 'e.g., 15000'}
              className={selectCls}
            />
            {Number(req.minBudget) > 0 && req.category === 'Sale' && (
              <span className="text-[11px] text-teal-700 font-medium">
                {formatCurrency(req.minBudget, { category: 'Sale' })}
              </span>
            )}
          </FilterField>

          <FilterField label={req.category === 'Sale' ? 'Max Budget (₹)' : 'Max Rent (₹/mo)'}>
            <input
              type="number"
              min="0"
              value={req.maxBudget}
              onChange={(e) => setField('maxBudget', e.target.value)}
              placeholder={req.category === 'Sale' ? 'e.g., 9500000' : 'e.g., 30000'}
              className={selectCls}
            />
            {Number(req.maxBudget) > 0 && req.category === 'Sale' && (
              <span className="text-[11px] text-teal-700 font-medium">
                {formatCurrency(req.maxBudget, { category: 'Sale' })}
              </span>
            )}
          </FilterField>

          <FilterField label="Min Carpet Area (sq. ft.)">
            <input
              type="number"
              min="0"
              value={req.minArea}
              onChange={(e) => setField('minArea', e.target.value)}
              placeholder="e.g., 850"
              className={selectCls}
            />
          </FilterField>

          <FilterField label="Max Carpet Area (sq. ft.)">
            <input
              type="number"
              min="0"
              value={req.maxArea}
              onChange={(e) => setField('maxArea', e.target.value)}
              placeholder="e.g., 1200"
              className={selectCls}
            />
          </FilterField>

          <FilterField label="Parking Requirement">
            <select
              value={req.parking}
              onChange={(e) => setField('parking', e.target.value)}
              className={selectCls}
            >
              <option value="">No Preference</option>
              <option value="required">Parking Required (Any)</option>
              <option value="Covered">Covered Parking Preferred</option>
              <option value="Open">Open Parking OK</option>
            </select>
          </FilterField>
        </div>
      </div>

      {/* Results */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Ranked Available {req.category} Matches ({results.length})
          </h2>
          <span className="text-xs text-slate-500">
            Sold, rented & inactive listings are automatically excluded
          </span>
        </div>

        {results.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {results.map((match) => (
              <RecommendationCard
                key={match.property.code}
                match={match}
                onOpen={(code) => navigate(`/properties/${code}`)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
            <Search className="w-9 h-9 text-slate-300 mx-auto" />
            <h3 className="mt-3 text-base font-semibold text-slate-800">
              No matching available {req.category.toLowerCase()} properties found
            </h3>
            <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
              Try relaxing the budget range, area, or location filter to surface nearby alternatives.
            </p>
            <button
              type="button"
              onClick={resetForm}
              className="mt-4 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              Reset Requirements
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const selectCls =
  'w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500';

function FilterField({ label, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      {children}
    </div>
  );
}
