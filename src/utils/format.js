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

export function escapeCsvCell(val) {
  if (val === null || val === undefined) return '';
  const str = Array.isArray(val) ? val.join('; ') : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
