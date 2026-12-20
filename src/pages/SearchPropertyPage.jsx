import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Clock, X, ArrowRight, SearchX, PlusCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PropertyDetailContent from '../components/PropertyDetailContent';
import { CodeBadge, StatusBadge } from '../components/Badges';
import { formatPropertyPrice, normalizeCode } from '../utils/format';

export default function SearchPropertyPage() {
  const {
    properties,
    recentSearches,
    route,
    navigate,
    findByCode,
    recordRecentSearch,
  } = useApp();

  const urlCode = route.params.get('code') || '';
  const [query, setQuery] = useState(urlCode);
  const [submittedCode, setSubmittedCode] = useState(normalizeCode(urlCode));
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Sync when URL query param changes (e.g., from Dashboard search or clicking Recent pill)
  useEffect(() => {
    const paramCode = normalizeCode(route.params.get('code') || '');
    if (paramCode) {
      setQuery(paramCode);
      setSubmittedCode(paramCode);
      const match = findByCode(paramCode);
      if (match) recordRecentSearch(match.code);
    }
  }, [route.params, findByCode, recordRecentSearch]);

  const normalizedQuery = normalizeCode(query);

  // Instant live match: if user types a complete valid code that exists, show it immediately!
  const instantMatch = useMemo(() => {
    if (submittedCode) return findByCode(submittedCode);
    if (normalizedQuery) return findByCode(normalizedQuery);
    return null;
  }, [submittedCode, normalizedQuery, findByCode]);

  // Helpful autocomplete suggestions when typing partial code
  const suggestions = useMemo(() => {
    if (!normalizedQuery || instantMatch) return [];
    return properties
      .filter((p) => {
        const c = normalizeCode(p.code);
        return (
          c.includes(normalizedQuery) ||
          (p.location?.locality || '').toLowerCase().includes(query.trim().toLowerCase()) ||
          (p.title || '').toLowerCase().includes(query.trim().toLowerCase())
        );
      })
      .slice(0, 6);
  }, [normalizedQuery, instantMatch, properties, query]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const clean = normalizeCode(query);
    if (!clean) return;
    setSubmittedCode(clean);
    const match = findByCode(clean);
    if (match) {
      recordRecentSearch(match.code);
    }
    navigate(`/search?code=${encodeURIComponent(clean)}`);
  };

  const handlePickCode = (code) => {
    const clean = normalizeCode(code);
    setQuery(clean);
    setSubmittedCode(clean);
    const match = findByCode(clean);
    if (match) recordRecentSearch(match.code);
    navigate(`/search?code=${encodeURIComponent(clean)}`);
  };

  const handleClear = () => {
    setQuery('');
    setSubmittedCode('');
    navigate('/search');
    inputRef.current?.focus();
  };

  const showNotFound = Boolean(submittedCode) && !instantMatch;

  return (
    <div className="space-y-6">
      {/* Search Bar Card */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6">
        <div className="mb-4">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Instant Property Code Search
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Type the code mentioned in the Instagram Reel (case-insensitive) to immediately pull up details and similar alternatives.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="instant-code-search-input"
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSubmittedCode('');
              }}
              placeholder="e.g., S001 or R001"
              className="w-full h-13 pl-12 pr-10 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 placeholder:text-slate-400 font-mono text-lg font-bold tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors"
              autoComplete="off"
              spellCheck="false"
            />
            {query && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="h-13 px-6 rounded-xl bg-slate-900 hover:bg-teal-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors shrink-0"
          >
            Lookup Code
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Suggestions dropdown inline */}
        {suggestions.length > 0 && (
          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 divide-y divide-slate-200/70 overflow-hidden">
            {suggestions.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => handlePickCode(item.code)}
                className="w-full px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-white text-left transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CodeBadge code={item.code} category={item.category} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{item.title}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {item.details?.configuration} • {item.location?.locality || item.location?.city}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-slate-900 tabular-nums hidden sm:inline">
                    {formatPropertyPrice(item)}
                  </span>
                  <StatusBadge status={item.status} size="sm" />
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Recent searched chips */}
        {recentSearches.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Recently searched:
            </span>
            {recentSearches.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => handlePickCode(code)}
                className={`px-2.5 py-1 rounded-lg border font-mono text-xs font-semibold transition-colors ${
                  instantMatch?.code === code
                    ? 'bg-slate-900 text-teal-300 border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400 hover:text-teal-800'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Area */}
      {instantMatch ? (
        <PropertyDetailContent
          property={instantMatch}
          onSelectAlternative={handlePickCode}
          showRecommendations
        />
      ) : showNotFound ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <SearchX className="w-6 h-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            No property found with this code.
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
            We couldn&apos;t find any property matching <code className="font-mono font-bold text-slate-800">{submittedCode}</code>. Double-check the Instagram Reel code or add it as a new listing.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleClear}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear Search
            </button>
            <button
              type="button"
              onClick={() => navigate('/properties')}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              Browse All Properties
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <Search className="w-9 h-9 text-slate-300 mx-auto" />
          <h2 className="mt-3 text-base font-semibold text-slate-800">
            Ready for instant lookup
          </h2>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            Enter a Sale code (<span className="font-mono font-semibold text-slate-700">S001</span>) or Rental code (<span className="font-mono font-semibold text-slate-700">R001</span>) above to display full details and recommended alternatives instantly.
          </p>
          {properties.length === 0 && (
            <button
              type="button"
              onClick={() => navigate('/add')}
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800"
            >
              <PlusCircle className="w-4 h-4" />
              Add Your First Property
            </button>
          )}
        </div>
      )}
    </div>
  );
}
