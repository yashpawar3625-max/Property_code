import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  PlusCircle,
  LayoutGrid,
  List,
  Eye,
  Edit3,
  Trash2,
  Copy,
  Check,
  MapPin,
  Maximize2,
  RotateCcw,
  Building2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROPERTY_STATUSES, PROPERTY_TYPES } from '../constants';
import { CodeBadge, CategoryBadge, StatusBadge } from '../components/Badges';
import PropertyPlaceholder from '../components/PropertyPlaceholder';
import ConfirmModal from '../components/ConfirmModal';
import {
  copyToClipboard,
  formatDate,
  formatPropertyPrice,
  getAreaLabel,
  getPrimaryArea,
  getPrimaryNumericPrice,
  normalizeImageUrl,
} from '../utils/format';

export default function AllPropertiesPage() {
  const {
    properties,
    settings,
    knownLocalities,
    route,
    navigate,
    updatePropertyStatus,
    deleteProperty,
    notify,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(route.params.get('category') || 'All');
  const [statusFilter, setStatusFilter] = useState(route.params.get('status') || 'All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [sortBy, setSortBy] = useState('recent');
  const [viewMode, setViewMode] = useState(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) return 'card';
    return settings.defaultViewMode || 'table';
  });
  const [copiedCode, setCopiedCode] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    setCategoryFilter(route.params.get('category') || 'All');
    setStatusFilter(route.params.get('status') || 'All');
  }, [route.params]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = properties.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (typeFilter !== 'All' && p.propertyType !== typeFilter) return false;
      if (locationFilter !== 'All' && (p.location?.locality || '').trim() !== locationFilter) return false;

      if (q) {
        const hay = [
          p.code,
          p.title,
          p.propertyType,
          p.details?.configuration,
          p.location?.locality,
          p.location?.area,
          p.location?.city,
          p.owner?.name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'updated':
          return new Date(b.updatedAt || b.dateAdded || 0) - new Date(a.updatedAt || a.dateAdded || 0);
        case 'price-asc':
          return getPrimaryNumericPrice(a) - getPrimaryNumericPrice(b);
        case 'price-desc':
          return getPrimaryNumericPrice(b) - getPrimaryNumericPrice(a);
        case 'area-asc':
          return getPrimaryArea(a) - getPrimaryArea(b);
        case 'area-desc':
          return getPrimaryArea(b) - getPrimaryArea(a);
        case 'code':
          return a.code.localeCompare(b.code, undefined, { numeric: true });
        case 'recent':
        default:
          return new Date(b.dateAdded || 0) - new Date(a.dateAdded || 0);
      }
    });

    return list;
  }, [properties, searchQuery, categoryFilter, statusFilter, typeFilter, locationFilter, sortBy]);

  const hasFilters =
    searchQuery || categoryFilter !== 'All' || statusFilter !== 'All' || typeFilter !== 'All' || locationFilter !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All');
    setStatusFilter('All');
    setTypeFilter('All');
    setLocationFilter('All');
    setSortBy('recent');
  };

  const handleCopy = async (code, e) => {
    e?.stopPropagation();
    const ok = await copyToClipboard(code);
    if (ok) {
      setCopiedCode(code);
      notify(`Code ${code} copied.`);
      window.setTimeout(() => setCopiedCode(null), 1500);
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteProperty(deleteTarget.code);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">All Properties</h1>
          <p className="text-sm text-slate-500">
            Showing <span className="font-semibold text-slate-800">{filtered.length}</span> of{' '}
            <span className="font-semibold text-slate-800">{properties.length}</span> properties
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Table view"
              aria-label="Table view"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Card view"
              aria-label="Card view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => navigate('/add')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-teal-700 transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            Add Property
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code (S001), locality, title..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="md:col-span-2 h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            <option value="Sale">Sale</option>
            <option value="Rental">Rental</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="md:col-span-2 h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
            aria-label="Filter by status"
          >
            <option value="All">All Statuses</option>
            {PROPERTY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="md:col-span-2 h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
            aria-label="Filter by property type"
          >
            <option value="All">All Types</option>
            {PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="md:col-span-2 h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
            aria-label="Filter by location"
          >
            <option value="All">All Localities</option>
            {knownLocalities.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
              aria-label="Sort properties"
            >
              <option value="recent">Recently Added</option>
              <option value="updated">Recently Updated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="area-desc">Area: Largest First</option>
              <option value="area-asc">Area: Smallest First</option>
              <option value="code">Property Code</option>
            </select>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="mt-3 text-base font-bold text-slate-800">
            {properties.length === 0 ? 'Your inventory is empty' : 'No properties match your filters'}
          </h2>
          <p className="mt-1 text-sm text-slate-500 max-w-sm mx-auto">
            {properties.length === 0
              ? 'Start adding Sale or Rental listings. Codes S001 and R001 will be generated automatically.'
              : 'Try adjusting your search or clearing the active filters.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/add')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-teal-700"
            >
              <PlusCircle className="w-4 h-4" />
              Add Property
            </button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        /* Table View (scrolls horizontally on small screens) */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Property</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Area</th>
                  <th className="py-3 px-4 text-right">Price / Rent</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((p) => (
                  <tr
                    key={p.code}
                    onClick={() => navigate(`/properties/${p.code}`)}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/properties/${p.code}`)}
                        >
                          <CodeBadge code={p.code} category={p.category} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleCopy(p.code, e)}
                          className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                          title="Copy code"
                          aria-label={`Copy code ${p.code}`}
                        >
                          {copiedCode === p.code ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 min-w-[210px] max-w-[300px]">
                      <div className="font-semibold text-slate-900 truncate group-hover:text-teal-800 transition-colors">
                        {p.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 truncate">
                        {p.propertyType}
                        {p.details?.configuration ? ` • ${p.details.configuration}` : ''}
                        {p.details?.furnishingStatus ? ` • ${p.details.furnishingStatus}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <CategoryBadge category={p.category} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600">
                      <div className="font-medium text-slate-800">{p.location?.locality || '—'}</div>
                      <div className="text-slate-500">{p.location?.city || ''}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-slate-700 tabular-nums">
                      {getAreaLabel(p)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="font-bold text-slate-900 tabular-nums">
                        {formatPropertyPrice(p)}
                      </div>
                      <div className="text-[11px] text-slate-400">{formatDate(p.dateAdded)}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={p.status}
                        onChange={(e) => updatePropertyStatus(p.code, e.target.value)}
                        className="text-xs font-semibold rounded-full border border-slate-200 bg-white px-2.5 py-1 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
                        aria-label={`Status for ${p.code}`}
                      >
                        {PROPERTY_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/properties/${p.code}`)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="View details"
                          aria-label={`View ${p.code}`}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/edit/${p.code}`)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-teal-700"
                          title="Edit"
                          aria-label={`Edit ${p.code}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete"
                          aria-label={`Delete ${p.code}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Card Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const cover = normalizeImageUrl(p.media?.photos?.[0]?.url);
            return (
              <div
                key={p.code}
                className="group bg-white rounded-2xl border border-slate-200 hover:border-teal-300 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/properties/${p.code}`)}
                  className="relative h-40 bg-slate-100 overflow-hidden w-full text-left"
                >
                  {cover ? (
                    <img
                      src={cover}
                      alt={p.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <PropertyPlaceholder propertyType={p.propertyType} />
                  )}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <CodeBadge code={p.code} category={p.category} />
                  </div>
                  <div className="absolute top-2.5 right-2.5">
                    <StatusBadge status={p.status} />
                  </div>
                </button>

                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 truncate">
                      {p.propertyType}
                    </span>
                    <CategoryBadge category={p.category} />
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/properties/${p.code}`)}
                    className="mt-1 text-left text-sm font-bold text-slate-900 line-clamp-1 hover:text-teal-800"
                  >
                    {p.title}
                  </button>

                  <div className="mt-2 text-lg font-extrabold text-slate-900 tabular-nums">
                    {formatPropertyPrice(p)}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    {p.details?.configuration && (
                      <span className="font-semibold text-slate-800">{p.details.configuration}</span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                      {getAreaLabel(p)}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {p.location?.locality || p.location?.city || '—'}
                    </span>
                  </div>

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/properties/${p.code}`)}
                      className="text-xs font-semibold text-teal-700 hover:text-teal-800"
                    >
                      View Details
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => handleCopy(p.code, e)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                        title="Copy code"
                      >
                        {copiedCode === p.code ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/edit/${p.code}`)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-teal-700"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete property ${deleteTarget?.code}?`}
        message={`This will permanently remove "${deleteTarget?.title}" from your inventory. The code ${deleteTarget?.code} will never be reused.`}
        confirmLabel="Delete Property"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
