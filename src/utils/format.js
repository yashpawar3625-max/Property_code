/**
 * Format Indian currency numbers cleanly:
 * - Sale: ₹85 Lakhs, ₹1.25 Cr, ₹42.5 Lakhs
 * - Rental: ₹22,000/mo or ₹22,000
 */
export function formatCurrency(amount, { category = 'Sale', compact = true, showSuffix = false } = {}) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return '—';

  if (category === 'Rental' || !compact) {
    const formatted = `₹${Math.round(num).toLocaleString('en-IN')}`;
    return category === 'Rental' && showSuffix ? `${formatted}/mo` : formatted;
  }

  if (num >= 10000000) {
    const cr = num / 10000000;
    const str = cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2).replace(/\.?0+$/, '');
    return `₹${str} Cr`;
  }
  if (num >= 100000) {
    const lakhs = num / 100000;
    const str = lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(2).replace(/\.?0+$/, '');
    return `₹${str} Lakh${lakhs === 1 ? '' : 's'}`;
  }
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

export function formatPropertyPrice(property, { compact = true, withSuffix = true } = {}) {
  if (!property) return '—';
  if (property.category === 'Sale') {
    return formatCurrency(property.financials?.askingPrice, { category: 'Sale', compact });
  }
  const rent = formatCurrency(property.financials?.monthlyRent, {
    category: 'Rental',
    compact: false,
    showSuffix: withSuffix,
  });
  return rent;
}

export function getPrimaryNumericPrice(property) {
  if (!property) return 0;
  return property.category === 'Sale'
    ? Number(property.financials?.askingPrice) || 0
    : Number(property.financials?.monthlyRent) || 0;
}

export function getPrimaryArea(property) {
  if (!property) return 0;
  const d = property.details || {};
  if (property.propertyType === 'Plot') {
    return Number(d.plotArea) || Number(d.carpetArea) || Number(d.builtUpArea) || 0;
  }
  return Number(d.carpetArea) || Number(d.builtUpArea) || Number(d.plotArea) || 0;
}

export function getAreaLabel(property) {
  const area = getPrimaryArea(property);
  if (!area) return '—';
  const unit = property?.propertyType === 'Plot' ? 'sq. ft. plot' : 'sq. ft.';
  return `${area.toLocaleString('en-IN')} ${unit}`;
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 0) return 'just now';
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

/**
 * Normalize a property code typed by the user.
 * Examples: "s001" -> "S001", " r012 " -> "R012"
 */
export function normalizeCode(raw) {
  if (!raw) return '';
  return String(raw).trim().toUpperCase().replace(/\s+/g, '');
}

/**
 * Parse prefix and numeric part of a code (e.g. "S014" -> { prefix: "S", num: 14 }).
 */
export function parseCode(code) {
  const norm = normalizeCode(code);
  const m = norm.match(/^([SR])(\d+)$/);
  if (!m) return null;
  return { prefix: m[1], num: parseInt(m[2], 10) };
}

/**
 * Format code from prefix and positive integer counter.
 */
export function formatCode(prefix, num) {
  return `${prefix}${String(num).padStart(3, '0')}`;
}

export function buildGoogleMapsUrl(property) {
  const link = property?.location?.googleMapsLink?.trim();
  if (link) {
    if (/^https?:\/\//i.test(link)) return link;
    return `https://${link}`;
  }
  const parts = [
    property?.location?.address,
    property?.location?.landmark,
    property?.location?.locality,
    property?.location?.area,
    property?.location?.city,
  ].filter(Boolean);
  if (parts.length === 0) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(', '))}`;
}

export function sanitizeExternalUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|data:image\/)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function computePricePerSqFt(askingPrice, carpetArea, builtUpArea, plotArea, propertyType) {
  const price = Number(askingPrice);
  if (!price || price <= 0) return 0;
  const denom =
    propertyType === 'Plot'
      ? Number(plotArea) || Number(carpetArea) || Number(builtUpArea)
      : Number(carpetArea) || Number(builtUpArea) || Number(plotArea);
  if (!denom || denom <= 0) return 0;
  return Math.round(price / denom);
}

export async function copyToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(String(text));
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = String(text);
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function normalizeImageUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url || url.startsWith('data:')) return url;

  // Auto-convert Google Drive share links into direct embeddable thumbnail URLs
  // Supports:
  // - https://drive.google.com/file/d/FILE_ID/view?...
  // - https://drive.google.com/open?id=FILE_ID
  // - https://drive.google.com/uc?id=FILE_ID or ?export=view&id=FILE_ID
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1200`;
  }
  const idMatch = url.match(/drive\.google\.com\/(?:open|uc)\?[^#]*[?&]?id=([a-zA-Z0-9_-]+)/i);
  if (idMatch) {
    return `https://drive.google.com/thumbnail?id=${idMatch[1]}&sz=w1200`;
  }

  return url;
}

export function sanitizeTelHref(phone) {
  if (!phone) return '';
  const cleaned = String(phone).replace(/[^+\d]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

export function compressImageFile(file, { maxWidth = 900, quality = 0.72 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to decode image.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function buildWhatsAppPropertyMessage(property, options = {}) {
  if (!property) return '';
  const { includeAmenities = true, includeMediaLinks = false, agencyName = '' } = options;
  const d = property.details || {};
  const loc = property.location || {};
  const fin = property.financials || {};
  const isSale = property.category === 'Sale';

  const lines = [];

  // Header (no website link, no owner info)
  lines.push(`🏡 *${property.title || property.propertyType || 'Property Details'}*`);
  const tagParts = [
    `Code: *${property.code}*`,
    property.category === 'Sale' ? 'For Sale' : 'For Rent',
    property.status && property.status !== 'Available' ? property.status : null,
  ].filter(Boolean);
  lines.push(tagParts.join(' • '));
  lines.push('');

  // Price / Financials
  lines.push(`💰 *${isSale ? 'Price' : 'Rent'}:* ${formatPropertyPrice(property)}`);
  if (isSale) {
    const extra = [];
    if (Number(fin.pricePerSqFt) > 0) {
      extra.push(`${formatCurrency(fin.pricePerSqFt)}/sq.ft.`);
    }
    if (fin.negotiable) {
      extra.push(`Negotiable: ${fin.negotiable}`);
    }
    if (extra.length) lines.push(`   ${extra.join(' • ')}`);
  } else {
    const rentExtra = [];
    if (Number(fin.securityDeposit) > 0) {
      rentExtra.push(`Deposit: ${formatCurrency(fin.securityDeposit)}`);
    }
    if (Number(fin.maintenanceCharges) > 0) {
      rentExtra.push(`Maintenance: ${formatCurrency(fin.maintenanceCharges)}/mo`);
    }
    if (fin.negotiable) {
      rentExtra.push(`Negotiable: ${fin.negotiable}`);
    }
    if (rentExtra.length) lines.push(`   ${rentExtra.join(' • ')}`);
  }

  // Location (public area/locality/city/landmark only — no owner details)
  const locParts = [loc.locality, loc.area, loc.city].filter(Boolean);
  if (locParts.length) {
    lines.push('');
    lines.push(`📍 *Location:* ${locParts.join(', ')}`);
    if (loc.landmark) lines.push(`   Landmark: ${loc.landmark}`);
  }

  // Specifications
  const specs = [];
  if (property.propertyType) specs.push(`• Type: ${property.propertyType}`);
  if (d.configuration) specs.push(`• Config: ${d.configuration}`);
  if (Number(d.carpetArea) > 0) specs.push(`• Carpet Area: ${Number(d.carpetArea).toLocaleString('en-IN')} sq.ft.`);
  if (Number(d.builtUpArea) > 0) specs.push(`• Built-up Area: ${Number(d.builtUpArea).toLocaleString('en-IN')} sq.ft.`);
  if (Number(d.plotArea) > 0) specs.push(`• Plot Area: ${Number(d.plotArea).toLocaleString('en-IN')} sq.ft.`);
  if (d.floor && d.totalFloors) specs.push(`• Floor: ${d.floor} of ${d.totalFloors}`);
  else if (d.floor) specs.push(`• Floor: ${d.floor}`);
  else if (d.totalFloors) specs.push(`• Total Floors: ${d.totalFloors}`);
  if (d.flatsPerFloor !== '' && d.flatsPerFloor !== undefined && d.flatsPerFloor !== null) {
    specs.push(`• Flats per Floor: ${d.flatsPerFloor}`);
  }
  if (d.furnishingStatus) specs.push(`• Furnishing: ${d.furnishingStatus}`);
  if (d.ageOfProperty) specs.push(`• Property Age: ${d.ageOfProperty}`);
  if (d.facing) specs.push(`• Facing: ${d.facing}`);
  if (d.parking) specs.push(`• Parking: ${d.parking}`);
  if (Number(d.bathrooms) > 0) specs.push(`• Bathrooms: ${d.bathrooms}`);
  if (Number(d.balconies) > 0) specs.push(`• Balconies: ${d.balconies}`);

  if (specs.length) {
    lines.push('');
    lines.push('📋 *Property Details:*');
    lines.push(...specs);
  }

  // Amenities
  if (includeAmenities && Array.isArray(d.amenities) && d.amenities.length > 0) {
    lines.push('');
    lines.push(`✨ *Amenities:* ${d.amenities.join(', ')}`);
  }

  // Always include Instagram video / Reel link when present
  const reelUrl = sanitizeExternalUrl(property.media?.instagramReelUrl);
  if (reelUrl) {
    lines.push('');
    lines.push(`🎥 *Instagram Video:* ${reelUrl}`);
  }

  // Optional extra media links (Drive / Video / PDF — never includes website URL)
  if (includeMediaLinks && property.media) {
    const mediaLines = [];
    for (const v of property.media.videos || []) {
      const u = sanitizeExternalUrl(v?.url);
      if (u) mediaLines.push(`• Video (${v.label || 'Tour'}): ${u}`);
    }
    for (const fp of property.media.floorPlans || []) {
      const u = sanitizeExternalUrl(fp?.url);
      if (u) mediaLines.push(`• Floor Plan (${fp.label || 'Plan'}): ${u}`);
    }
    for (const doc of property.media.documents || []) {
      const u = sanitizeExternalUrl(doc?.url);
      if (u) mediaLines.push(`• Document (${doc.label || 'PDF'}): ${u}`);
    }
    if (mediaLines.length > 0) {
      lines.push('');
      lines.push('📎 *More Videos / Floor Plans / PDFs:*');
      lines.push(...mediaLines);
    }
  }

  if (agencyName) {
    lines.push('');
    lines.push(`_${agencyName}_`);
  }

  const inquiryPhone = String(property.inquiryPhone || '').trim();
  if (inquiryPhone) {
    lines.push('');
    lines.push(`📞 *For Inquiry:* ${inquiryPhone}`);
  }

  lines.push('');
  lines.push('Reply to this message to schedule a visit!');

  return lines.join('\n');
}

export function buildWhatsAppShareUrl(message) {
  return `https://wa.me/?text=${encodeURIComponent(message || '')}`;
}

export function escapeCsvCell(val) {
  if (val === null || val === undefined) return '';
  const str = Array.isArray(val) ? val.join('; ') : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
