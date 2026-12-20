import React, { useEffect, useState } from 'react';
import {
  X,
  MessageCircle,
  Copy,
  Check,
  ShieldCheck,
  MapPin,
  Building2,
  Maximize2,
  Layers,
  Compass,
  Car,
  Bath,
  Sun,
  Sparkles,
  Home,
  ChevronLeft,
  ChevronRight,
  Video,
  FileText,
  ExternalLink,
  Instagram,
  Calendar,
  Phone,
} from 'lucide-react';
import {
  buildWhatsAppPropertyMessage,
  buildWhatsAppShareUrl,
  copyToClipboard,
  formatCurrency,
  formatPropertyPrice,
  normalizeImageUrl,
  sanitizeExternalUrl,
  sanitizeTelHref,
} from '../utils/format';
import { CodeBadge, CategoryBadge, StatusBadge } from './Badges';
import PropertyPlaceholder from './PropertyPlaceholder';

export default function PropertyShareModal({ open, property, agencyName, onClose, onNotify }) {
  const [includeAmenities, setIncludeAmenities] = useState(true);
  const [includeMediaLinks, setIncludeMediaLinks] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [copied, setCopied] = useState(false);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [showAllAmenities, setShowAllAmenities] = useState(false);

  useEffect(() => {
    if (!open || !property) return;
    setPhotoIdx(0);
    setShowAllAmenities(false);
  }, [open, property]);

  useEffect(() => {
    if (!open || !property) return;
    setMessageText(
      buildWhatsAppPropertyMessage(property, {
        includeAmenities,
        includeMediaLinks,
        agencyName: agencyName && agencyName !== 'PropCode Desk' ? agencyName : '',
      })
    );
  }, [open, property, includeAmenities, includeMediaLinks, agencyName]);

  if (!open || !property) return null;

  const d = property.details || {};
  const loc = property.location || {};
  const fin = property.financials || {};
  const media = property.media || {};
  const isSale = property.category === 'Sale';

  const photos = (media.photos || []).map((p) => ({
    ...p,
    url: normalizeImageUrl(p.url),
  }));
  const currentPhoto = photos[photoIdx] || null;
  const videos = media.videos || [];
  const floorPlans = media.floorPlans || [];
  const documents = media.documents || [];
  const reelUrl = sanitizeExternalUrl(media.instagramReelUrl);
  const hasAnyMediaLinks = Boolean(reelUrl || videos.length || floorPlans.length || documents.length);
  const hasExtraMediaLinks = Boolean(videos.length || floorPlans.length || documents.length);

  const locLine = [loc.locality, loc.area, loc.city].filter(Boolean).join(', ');
  const amenitiesList = Array.isArray(d.amenities) ? d.amenities : [];
  const visibleAmenities = showAllAmenities ? amenitiesList : amenitiesList.slice(0, 8);

  const handleCopy = async () => {
    const ok = await copyToClipboard(messageText);
    if (ok) {
      setCopied(true);
      onNotify?.('WhatsApp message copied! Owner details excluded.');
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleWhatsAppShare = () => {
    const url = buildWhatsAppShareUrl(messageText);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const prevPhoto = () => {
    if (photos.length <= 1) return;
    setPhotoIdx((i) => (i - 1 + photos.length) % photos.length);
  };

  const nextPhoto = () => {
    if (photos.length <= 1) return;
    setPhotoIdx((i) => (i + 1) % photos.length);
  };

  const specChips = [
    { label: 'Type', value: property.propertyType, icon: Building2 },
    { label: 'Config', value: d.configuration, icon: Home },
    {
      label: 'Carpet Area',
      value: Number(d.carpetArea) > 0 ? `${Number(d.carpetArea).toLocaleString('en-IN')} sq.ft.` : '',
      icon: Maximize2,
    },
    {
      label: 'Built-up Area',
      value: Number(d.builtUpArea) > 0 ? `${Number(d.builtUpArea).toLocaleString('en-IN')} sq.ft.` : '',
      icon: Building2,
    },
    {
      label: 'Plot Area',
      value: Number(d.plotArea) > 0 ? `${Number(d.plotArea).toLocaleString('en-IN')} sq.ft.` : '',
      icon: Maximize2,
    },
    {
      label: 'Floor',
      value:
        d.floor && d.totalFloors
          ? `${d.floor} of ${d.totalFloors}`
          : d.floor || (d.totalFloors ? `Total ${d.totalFloors}` : ''),
      icon: Layers,
    },
    {
      label: 'Flats / Floor',
      value:
        d.flatsPerFloor !== '' && d.flatsPerFloor !== undefined && d.flatsPerFloor !== null
          ? String(d.flatsPerFloor)
          : '',
      icon: Building2,
    },
    { label: 'Furnishing', value: d.furnishingStatus, icon: Sparkles },
    { label: 'Property Age', value: d.ageOfProperty, icon: Calendar },
    { label: 'Facing', value: d.facing, icon: Compass },
    { label: 'Parking', value: d.parking, icon: Car },
    {
      label: 'Bathrooms',
      value: Number(d.bathrooms) > 0 ? String(d.bathrooms) : '',
      icon: Bath,
    },
    {
      label: 'Balconies',
      value: Number(d.balconies) > 0 ? String(d.balconies) : '',
      icon: Sun,
    },
  ].filter((item) => item.value);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive property card & WhatsApp share"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[94vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 shrink-0">
          <div>
            <h3 className="text-base font-bold text-slate-900">Client Property Card & Share</h3>
            <p className="text-[11px] text-slate-500">
              Interactive preview with all details, photos & videos — owner info hidden.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close share dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Interactive Client Property Card */}
          <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-md bg-white">
            {/* Photo Carousel */}
            <div className="relative h-56 sm:h-64 bg-slate-900 overflow-hidden group">
              {currentPhoto ? (
                <img
                  src={currentPhoto.url}
                  alt={currentPhoto.caption || property.title}
                  className="w-full h-full object-cover transition-all duration-300"
                />
              ) : (
                <PropertyPlaceholder propertyType={property.propertyType} />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/30 pointer-events-none" />

              {/* Top badges */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <CodeBadge code={property.code} size="sm" />
                  <CategoryBadge category={property.category} />
                  <StatusBadge status={property.status} />
                </div>
                {photos.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-950/70 text-white text-[11px] font-semibold tabular-nums backdrop-blur-xs">
                    {photoIdx + 1} / {photos.length}
                  </span>
                )}
              </div>

              {/* Carousel arrows */}
              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevPhoto}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white flex items-center justify-center backdrop-blur-xs transition"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextPhoto}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white flex items-center justify-center backdrop-blur-xs transition"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              {/* Bottom price & title overlay */}
              <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                <div className="flex items-baseline flex-wrap gap-x-2.5 gap-y-0.5">
                  <span className="text-xl sm:text-2xl font-extrabold leading-tight tabular-nums">
                    {formatPropertyPrice(property)}
                  </span>
                  {isSale && Number(fin.pricePerSqFt) > 0 && (
                    <span className="text-xs font-medium text-teal-200 tabular-nums">
                      {formatCurrency(fin.pricePerSqFt)}/sq.ft.
                    </span>
                  )}
                  {fin.negotiable === 'Yes' && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-500/25 text-teal-200 border border-teal-400/30">
                      Negotiable
                    </span>
                  )}
                </div>
                <div className="text-sm font-semibold text-white/95 truncate mt-0.5">
                  {property.title}
                </div>
                {currentPhoto?.caption && (
                  <div className="text-[11px] text-slate-300 truncate">{currentPhoto.caption}</div>
                )}
              </div>
            </div>

            {/* Thumbnail strip */}
            {photos.length > 1 && (
              <div className="flex gap-1.5 px-3.5 py-2 bg-slate-50 border-b border-slate-100 overflow-x-auto">
                {photos.map((p, idx) => (
                  <button
                    key={p.id || idx}
                    type="button"
                    onClick={() => setPhotoIdx(idx)}
                    className={`relative w-14 h-10 rounded-lg overflow-hidden shrink-0 border-2 transition ${idx === photoIdx ? 'border-teal-500 ring-1 ring-teal-300' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                  >
                    <img src={p.url} alt={p.caption || `Photo ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="p-4 space-y-4">
              {/* Location */}
              {locLine && (
                <div className="flex items-start gap-2 text-xs text-slate-600">
                  <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 text-sm">{locLine}</strong>
                    {loc.landmark && (
                      <div className="text-xs text-slate-500">Landmark: {loc.landmark}</div>
                    )}
                  </div>
                </div>
              )}

              {/* Rental extras */}
              {!isSale && (Number(fin.securityDeposit) > 0 || Number(fin.maintenanceCharges) > 0) && (
                <div className="flex flex-wrap gap-2 text-xs">
                  {Number(fin.securityDeposit) > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-semibold">
                      Deposit: {formatCurrency(fin.securityDeposit)}
                    </span>
                  )}
                  {Number(fin.maintenanceCharges) > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                      Maintenance: {formatCurrency(fin.maintenanceCharges)}/mo
                    </span>
                  )}
                </div>
              )}

              {/* Full specs grid */}
              {specChips.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {specChips.map((chip) => {
                    const Icon = chip.icon;
                    return (
                      <div
                        key={chip.label}
                        className="rounded-xl bg-slate-50 border border-slate-100 px-2.5 py-2 flex items-center gap-2"
                      >
                        <Icon className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-500 leading-none">{chip.label}</div>
                          <div className="text-xs font-bold text-slate-800 truncate mt-0.5">
                            {chip.value}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Interactive Videos, Reel, Floor Plans & PDFs */}
              {hasAnyMediaLinks && (
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Videos, Floor Plans & Documents
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {reelUrl && (
                      <a
                        href={reelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-50 border border-pink-200 text-pink-800 text-xs font-semibold hover:bg-pink-100 transition"
                      >
                        <Instagram className="w-3.5 h-3.5" />
                        Watch Reel
                        <ExternalLink className="w-3 h-3 opacity-70" />
                      </a>
                    )}
                    {videos.map((v, i) => {
                      const u = sanitizeExternalUrl(v?.url);
                      if (!u) return null;
                      return (
                        <a
                          key={v.id || i}
                          href={u}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold hover:opacity-90 transition"
                        >
                          <Video className="w-3.5 h-3.5" />
                          {v.label || `Video ${i + 1}`}
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      );
                    })}
                    {floorPlans.map((fp, i) => {
                      const u = sanitizeExternalUrl(fp?.url);
                      if (!u) return null;
                      return (
                        <a
                          key={fp.id || i}
                          href={u}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:opacity-90 transition"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          {fp.label || `Floor Plan ${i + 1}`}
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      );
                    })}
                    {documents.map((doc, i) => {
                      const u = sanitizeExternalUrl(doc?.url);
                      if (!u) return null;
                      return (
                        <a
                          key={doc.id || i}
                          href={u}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold hover:opacity-90 transition"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {doc.label || `Document ${i + 1}`}
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Amenities */}
              {includeAmenities && amenitiesList.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Amenities ({amenitiesList.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {visibleAmenities.map((a) => (
                      <span
                        key={a}
                        className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200"
                      >
                        {a}
                      </span>
                    ))}
                    {amenitiesList.length > 8 && (
                      <button
                        type="button"
                        onClick={() => setShowAllAmenities((v) => !v)}
                        className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                      >
                        {showAllAmenities ? 'Show less' : `+${amenitiesList.length - 8} more`}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Inquiry Phone (public contact, separate from owner) */}
              {property.inquiryPhone && (
                <a
                  href={sanitizeTelHref(property.inquiryPhone)}
                  className="flex items-center justify-between gap-2 rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-2.5 text-teal-800 hover:bg-teal-100 transition"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-semibold">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    For Inquiry
                  </span>
                  <span className="text-sm font-bold tabular-nums">{property.inquiryPhone}</span>
                </a>
              )}

              {/* Privacy guarantee badge */}
              <div className="flex items-center gap-1.5 pt-2.5 border-t border-slate-100 text-[11px] font-semibold text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                Owner name, phone & broker details are hidden automatically.
              </div>
            </div>
          </div>

          {/* Toggles + Editable WhatsApp text preview */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="wa-msg-preview"
                className="text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                WhatsApp Message (Editable)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {amenitiesList.length > 0 && (
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeAmenities}
                      onChange={(e) => setIncludeAmenities(e.target.checked)}
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    Include amenities
                  </label>
                )}
                {hasExtraMediaLinks && (
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeMediaLinks}
                      onChange={(e) => setIncludeMediaLinks(e.target.checked)}
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    Include Drive/PDF links
                  </label>
                )}
              </div>
            </div>
            <textarea
              id="wa-msg-preview"
              rows={7}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-mono leading-relaxed text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row gap-2 shrink-0 pb-safe">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm active:scale-[0.98] transition"
          >
            <MessageCircle className="w-4 h-4" />
            Share on WhatsApp
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold active:scale-[0.98] transition"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Message
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
