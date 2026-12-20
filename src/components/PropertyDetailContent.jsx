import React, { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Phone,
  MapPin,
  Instagram,
  Printer,
  Edit3,
  Trash2,
  ExternalLink,
  Calendar,
  Building2,
  Layers,
  Compass,
  Car,
  Bath,
  Sun,
  FileText,
  Video,
  Image as ImageIcon,
  ShieldAlert,
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  MessageCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROPERTY_STATUSES } from '../constants';
import { CodeBadge, CategoryBadge, StatusBadge } from './Badges';
import PropertyPlaceholder from './PropertyPlaceholder';
import RecommendationCard from './RecommendationCard';
import ConfirmModal from './ConfirmModal';
import PropertyShareModal from './PropertyShareModal';
import { findSimilarProperties } from '../services/matching';
import {
  buildGoogleMapsUrl,
  copyToClipboard,
  formatCurrency,
  formatDate,
  formatPropertyPrice,
  getAreaLabel,
  normalizeImageUrl,
  sanitizeExternalUrl,
  sanitizeTelHref,
} from '../utils/format';

export default function PropertyDetailContent({ property, onSelectAlternative, showRecommendations = true }) {
  const {
    properties,
    settings,
    navigate,
    notify,
    updatePropertyStatus,
    deleteProperty,
  } = useApp();

  const [copiedKey, setCopiedKey] = useState(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [includeOwnerOnPrint, setIncludeOwnerOnPrint] = useState(
    settings.showPrintOwnerDefault ?? true
  );
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const photos = (property?.media?.photos || []).map((p) => ({
    ...p,
    url: normalizeImageUrl(p.url),
  }));
  const mapsUrl = buildGoogleMapsUrl(property);
  const reelUrl = sanitizeExternalUrl(property?.media?.instagramReelUrl);

  const similarMatches = useMemo(() => {
    if (!showRecommendations || !property) return [];
    return findSimilarProperties(property, properties, {
      limit: 3,
      minScore: settings.minMatchScore ?? 30,
      nearbyClusters: settings.nearbyClusters,
    });
  }, [property, properties, showRecommendations, settings]);

  if (!property) return null;

  const handleCopy = async (text, key, label) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      notify(`${label} copied: ${text}`);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } else {
      notify('Could not copy to clipboard.', 'error');
    }
  };

  const handleDelete = () => {
    deleteProperty(property.code);
    setConfirmDeleteOpen(false);
    navigate('/properties');
  };

  const handleAltOpen = (code) => {
    if (onSelectAlternative) onSelectAlternative(code);
    else navigate(`/properties/${code}`);
  };

  const d = property.details || {};
  const loc = property.location || {};
  const fin = property.financials || {};
  const owner = property.owner || {};
  const media = property.media || {};

  const pricePerSqFtDisplay =
    fin.pricePerSqFt > 0
      ? `₹${Number(fin.pricePerSqFt).toLocaleString('en-IN')} / sq. ft.`
      : '—';

  return (
    <div className="space-y-6">
      {/* Print-only executive header */}
      <div className="print-only border-b-2 border-slate-900 pb-3 mb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{settings.agencyName}</h1>
            <p className="text-xs text-slate-600">{settings.agencyTagline} • {settings.agencyPhone}</p>
          </div>
          <div className="text-right">
            <div className="text-lg font-mono font-bold text-slate-900">{property.code}</div>
            <div className="text-xs text-slate-600">{property.category} • {property.status}</div>
          </div>
        </div>
      </div>

      {/* Top Property Hero Card */}
      <div className="print-card bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Header Bar */}
        <div className="p-5 sm:p-6 border-b border-slate-100">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div className="space-y-2.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <CodeBadge code={property.code} category={property.category} size="lg" />
                <button
                  type="button"
                  onClick={() => handleCopy(property.code, 'code', 'Property code')}
                  className="no-print inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  title="Copy property code"
                >
                  {copiedKey === 'code' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  Copy
                </button>
                <CategoryBadge category={property.category} size="md" />
                <StatusBadge status={property.status} size="md" />
                <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1 ml-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Added {formatDate(property.dateAdded)}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
                {property.title}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Building2 className="w-4 h-4 text-slate-400" />
                  {property.propertyType}
                  {d.configuration ? ` • ${d.configuration}` : ''}
                </span>
                {(loc.locality || loc.city) && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {[loc.locality, loc.area, loc.city].filter(Boolean).join(', ')}
                  </span>
                )}
              </div>
            </div>

            {/* Price & Status Quick Control */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0">
              <div className="lg:text-right">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {property.category === 'Sale' ? 'Asking Price' : 'Monthly Rent'}
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums leading-tight">
                  {formatPropertyPrice(property)}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {property.category === 'Sale' && fin.pricePerSqFt > 0
                    ? `${pricePerSqFtDisplay} • Negotiable: ${fin.negotiable || 'No'}`
                    : `Negotiable: ${fin.negotiable || 'No'}`}
                </div>
              </div>

              <div className="no-print flex items-center gap-2">
                <label htmlFor={`status-${property.code}`} className="text-xs font-medium text-slate-500">
                  Status:
                </label>
                <select
                  id={`status-${property.code}`}
                  value={property.status}
                  onChange={(e) => updatePropertyStatus(property.code, e.target.value)}
                  className="text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {PROPERTY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Action toolbar */}
          <div className="no-print mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
            {owner.phone && (
              <a
                href={sanitizeTelHref(owner.phone)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 active:scale-95 transition-all"
              >
                <Phone className="w-3.5 h-3.5" />
                Call Owner
              </a>
            )}
            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 active:scale-95 transition-all shadow-xs"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Share on WhatsApp
            </button>
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-rose-500" />
                Open in Google Maps
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            )}
            {reelUrl && (
              <a
                href={reelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-pink-200 bg-pink-50 text-pink-800 text-xs font-semibold hover:bg-pink-100 transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
                Open Instagram Reel
                <ExternalLink className="w-3 h-3 text-pink-500" />
              </a>
            )}

            <div className="flex-1" />

            <label className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-500 mr-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeOwnerOnPrint}
                onChange={(e) => setIncludeOwnerOnPrint(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              Print owner info
            </label>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={() => navigate(`/edit/${property.code}`)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        </div>

        {/* Photo Gallery strip */}
        {photos.length > 0 ? (
          <div className="p-5 sm:p-6 bg-slate-50/70 border-b border-slate-100">
            <div className={`grid gap-3 ${photos.length === 1 ? 'grid-cols-1 max-w-2xl' : photos.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
              {photos.map((photo, idx) => (
                <button
                  key={photo.id || idx}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className="group relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-200 border border-slate-200 text-left focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <img
                    src={photo.url}
                    alt={photo.caption || `${property.code} photo ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  {photo.caption && (
                    <div className="no-print absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent px-3 py-2">
                      <span className="text-xs text-white font-medium line-clamp-1">{photo.caption}</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="no-print h-44 bg-slate-100 border-b border-slate-100">
            <PropertyPlaceholder propertyType={property.propertyType} />
          </div>
        )}

        {/* Details Grid */}
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 columns: Specs, Location, Notes, Amenities */}
          <div className="lg:col-span-2 space-y-6">
            {/* Key Specs */}
            <section className="print-break-avoid">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
                Property Details
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <SpecTile label="Configuration" value={d.configuration || '—'} />
                <SpecTile label="Carpet Area" value={d.carpetArea ? `${Number(d.carpetArea).toLocaleString('en-IN')} sq. ft.` : '—'} />
                <SpecTile label="Built-up Area" value={d.builtUpArea ? `${Number(d.builtUpArea).toLocaleString('en-IN')} sq. ft.` : '—'} />
                {Number(d.plotArea) > 0 && (
                  <SpecTile label="Plot Area" value={`${Number(d.plotArea).toLocaleString('en-IN')} sq. ft.`} />
                )}
                <SpecTile
                  label="Floor"
                  value={
                    d.floor && d.totalFloors
                      ? `${d.floor} of ${d.totalFloors}`
                      : d.floor || (d.totalFloors ? `Total ${d.totalFloors}` : '—')
                  }
                  icon={Layers}
                />
                {d.flatsPerFloor !== '' && d.flatsPerFloor !== undefined && d.flatsPerFloor !== null && (
                  <SpecTile label="Flats per Floor" value={String(d.flatsPerFloor)} icon={Building2} />
                )}
                <SpecTile label="Furnishing" value={d.furnishingStatus || '—'} />
                <SpecTile label="Property Age" value={d.ageOfProperty || '—'} />
                <SpecTile label="Facing" value={d.facing || '—'} icon={Compass} />
                <SpecTile label="Parking" value={d.parking || '—'} icon={Car} />
                <SpecTile label="Bathrooms" value={d.bathrooms !== '' && d.bathrooms !== undefined ? String(d.bathrooms) : '—'} icon={Bath} />
                <SpecTile label="Balconies" value={d.balconies !== '' && d.balconies !== undefined ? String(d.balconies) : '—'} icon={Sun} />
              </div>
            </section>

            {/* Amenities */}
            {d.amenities && d.amenities.length > 0 && (
              <section className="print-break-avoid">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-2.5">
                  Amenities
                </h3>
                <div className="flex flex-wrap gap-2">
                  {d.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="inline-flex items-center px-3 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium border border-slate-200/70"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Location */}
            <section className="print-break-avoid">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Location Information
                </h3>
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print text-xs font-semibold text-teal-700 hover:text-teal-800 inline-flex items-center gap-1"
                  >
                    View Map
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2 text-sm">
                <div className="font-medium text-slate-900">{loc.address || 'Address not specified'}</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200/70 text-xs">
                  <div>
                    <span className="text-slate-500 block">Locality</span>
                    <span className="font-semibold text-slate-800">{loc.locality || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Area / Zone</span>
                    <span className="font-semibold text-slate-800">{loc.area || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">City</span>
                    <span className="font-semibold text-slate-800">{loc.city || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Landmark</span>
                    <span className="font-semibold text-slate-800">{loc.landmark || '—'}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Notes */}
            <section className="print-break-avoid">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-2.5">
                Notes & Highlights
              </h3>
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                {property.notes?.trim() || 'No additional notes recorded for this property.'}
              </div>
            </section>

            {/* Media References (Videos, Floor Plans, Docs) */}
            {(media.videos?.length > 0 || media.floorPlans?.length > 0 || media.documents?.length > 0) && (
              <section className="no-print">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-2.5">
                  Attached Media References
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(media.videos || []).map((v, i) => (
                    <a
                      key={v.id || `v-${i}`}
                      href={sanitizeExternalUrl(v.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-teal-300 bg-white text-xs font-medium text-slate-800"
                    >
                      <Video className="w-4 h-4 text-teal-600 shrink-0" />
                      <span className="flex-1 truncate">{v.label || 'Property Video'}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </a>
                  ))}
                  {(media.floorPlans || []).map((f, i) => (
                    <a
                      key={f.id || `f-${i}`}
                      href={sanitizeExternalUrl(f.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-teal-300 bg-white text-xs font-medium text-slate-800"
                    >
                      <ImageIcon className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="flex-1 truncate">{f.label || 'Floor Plan'}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </a>
                  ))}
                  {(media.documents || []).map((doc, i) => (
                    <a
                      key={doc.id || `d-${i}`}
                      href={sanitizeExternalUrl(doc.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-teal-300 bg-white text-xs font-medium text-slate-800"
                    >
                      <FileText className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className="flex-1 truncate">{doc.label || 'Document'}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right column: Financials & Internal Owner Contact */}
          <div className="space-y-5">
            {/* Financial Summary */}
            <section className="print-break-avoid rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-teal-700" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  {property.category === 'Sale' ? 'Sale Financials' : 'Rental Financials'}
                </h3>
              </div>

              {property.category === 'Sale' ? (
                <dl className="space-y-2.5 text-sm">
                  <FinRow label="Asking Price" value={formatCurrency(fin.askingPrice, { category: 'Sale', compact: true })} sub={fin.askingPrice ? `(${formatCurrency(fin.askingPrice, { category: 'Sale', compact: false })})` : ''} />
                  <FinRow label="Negotiable" value={fin.negotiable || '—'} />
                  <FinRow label="Price / Sq. Ft." value={pricePerSqFtDisplay} />
                  <FinRow label="Primary Area" value={getAreaLabel(property)} />
                </dl>
              ) : (
                <dl className="space-y-2.5 text-sm">
                  <FinRow label="Monthly Rent" value={formatCurrency(fin.monthlyRent, { category: 'Rental', compact: false, showSuffix: true })} />
                  <FinRow label="Security Deposit" value={formatCurrency(fin.securityDeposit, { category: 'Rental', compact: false })} />
                  <FinRow label="Maintenance" value={fin.maintenanceCharges ? `${formatCurrency(fin.maintenanceCharges, { category: 'Rental', compact: false })}/mo` : '—'} />
                  <FinRow label="Negotiable" value={fin.negotiable || '—'} />
                </dl>
              )}
            </section>

            {/* Owner / Contact (Internal Only) */}
            <section className={`${includeOwnerOnPrint ? '' : 'no-print'} print-break-avoid rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Owner & Contact
                </h3>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                  <ShieldAlert className="w-3 h-3" />
                  Internal Only
                </span>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">Owner Name</span>
                  <span className="font-semibold text-slate-900">{owner.name || '—'}</span>
                </div>

                <div>
                  <span className="text-xs text-slate-500 block">Contact Number</span>
                  {owner.phone ? (
                    <div className="mt-1 flex items-center gap-2">
                      <a
                        href={sanitizeTelHref(owner.phone)}
                        className="font-mono font-bold text-teal-800 hover:underline"
                      >
                        {owner.phone}
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(owner.phone, 'phone', 'Contact number')}
                        className="no-print p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                        title="Copy contact number"
                      >
                        {copiedKey === 'phone' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </div>

                {owner.alternatePhone && (
                  <div>
                    <span className="text-xs text-slate-500 block">Alternate Number</span>
                    <div className="mt-1 flex items-center gap-2">
                      <a
                        href={sanitizeTelHref(owner.alternatePhone)}
                        className="font-mono font-semibold text-slate-800 hover:underline"
                      >
                        {owner.alternatePhone}
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(owner.alternatePhone, 'alt', 'Alternate number')}
                        className="no-print p-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                        title="Copy alternate number"
                      >
                        {copiedKey === 'alt' ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 grid grid-cols-1 gap-2">
                  <div>
                    <span className="text-xs text-slate-500 block">Ownership Type</span>
                    <span className="font-medium text-slate-800">{owner.ownershipType || '—'}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Broker / Agent Details</span>
                    <span className="font-medium text-slate-800">{owner.brokerDetails || '—'}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick metadata */}
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-xs text-slate-500 space-y-1">
              <div className="flex justify-between">
                <span>Date Added</span>
                <span className="font-medium text-slate-700">{formatDate(property.dateAdded)}</span>
              </div>
              <div className="flex justify-between">
                <span>Last Updated</span>
                <span className="font-medium text-slate-700">{formatDate(property.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Intelligent Recommendations Section */}
      {showRecommendations && (
        <section className="no-print space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
                <Sparkles className="w-4 h-4" />
                Intelligent Matching Engine
              </div>
              <h3 className="mt-1 text-lg font-bold text-slate-900">
                Recommended Alternative {property.category} Properties
              </h3>
              <p className="text-sm text-slate-500">
                Automatically ranked from available <span className="font-semibold">{property.category}</span> inventory by location, configuration, budget, type, area, and amenities. Sold, rented, and inactive properties are excluded.
              </p>
            </div>
          </div>

          {similarMatches.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {similarMatches.map((m) => (
                <RecommendationCard key={m.property.code} match={m} onOpen={handleAltOpen} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center">
              <Sparkles className="w-8 h-8 text-slate-300 mx-auto" />
              <h4 className="mt-3 text-sm font-semibold text-slate-900">
                No suitable {property.category.toLowerCase()} alternatives found
              </h4>
              <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                There are currently no other available {property.category.toLowerCase()} properties matching {property.code}&apos;s criteria closely enough. Add more inventory or try the Client Requirement Search.
              </p>
            </div>
          )}
        </section>
      )}

      {/* Lightbox Modal */}
      {lightboxIdx !== null && photos[lightboxIdx] && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="Close gallery"
          >
            <X className="w-6 h-6" />
          </button>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + photos.length) % photos.length);
                }}
                className="absolute left-4 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % photos.length);
                }}
                className="absolute right-4 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Next photo"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-5xl max-h-[85vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={photos[lightboxIdx].url}
              alt={photos[lightboxIdx].caption || property.title}
              className="max-h-[78vh] max-w-full rounded-xl object-contain shadow-2xl"
            />
            <div className="text-center text-sm text-slate-200">
              {photos[lightboxIdx].caption || `${property.code} — Photo ${lightboxIdx + 1} of ${photos.length}`}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={confirmDeleteOpen}
        title={`Delete property ${property.code}?`}
        message={`This will permanently remove "${property.title}" from your inventory. The code ${property.code} will never be reused for future properties.`}
        confirmLabel="Delete Property"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />

      <PropertyShareModal
        open={shareModalOpen}
        property={property}
        agencyName={settings.agencyName}
        onClose={() => setShareModalOpen(false)}
        onNotify={notify}
      />
    </div>
  );
}

function SpecTile({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
        {Icon && <Icon className="w-3.5 h-3.5 text-slate-400" />}
        <span>{label}</span>
      </div>
      <div className="mt-0.5 text-sm font-semibold text-slate-900 truncate">{value}</div>
    </div>
  );
}

function FinRow({ label, value, sub }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-slate-200/60 pb-2 last:border-0 last:pb-0">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="text-right">
        <span className="font-bold text-slate-900 tabular-nums">{value}</span>
        {sub && <span className="block text-[11px] text-slate-500 tabular-nums">{sub}</span>}
      </dd>
    </div>
  );
}
