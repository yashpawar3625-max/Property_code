import { DEFAULT_SETTINGS, PROPERTY_STATUSES } from '../constants';
import { SEED_COUNTERS, SEED_PROPERTIES } from '../data/seedData';
import { escapeCsvCell, formatCode, normalizeCode, parseCode } from '../utils/format';

const KEYS = {
  properties: 'propcode_properties_v2',
  counters: 'propcode_counters_v2',
  recentSearches: 'propcode_recent_searches_v2',
  settings: 'propcode_settings_v2',
  initialized: 'propcode_initialized_v2',
  isDemo: 'propcode_is_demo_v2',
};

const LEGACY_KEYS = [
  'propcode_properties_v1',
  'propcode_counters_v1',
  'propcode_recent_searches_v1',
  'propcode_settings_v1',
  'propcode_initialized_v1',
  'propcode_is_demo_v1',
];

const SCHEMA_VERSION = 1;

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err?.name === 'QuotaExceededError'
          ? 'Browser storage is full. Remove large embedded image previews and use external image URLs instead.'
          : 'Failed to save to browser storage.',
    };
  }
}

function reconcileCounters(properties, counters) {
  let maxS = Number(counters?.S) || 0;
  let maxR = Number(counters?.R) || 0;
  for (const p of properties || []) {
    const parsed = parseCode(p?.code);
    if (!parsed) continue;
    if (parsed.prefix === 'S' && parsed.num > maxS) maxS = parsed.num;
    if (parsed.prefix === 'R' && parsed.num > maxR) maxR = parsed.num;
  }
  return { S: maxS, R: maxR };
}

/**
 * Modular Storage Adapter
 * Currently backed by browser LocalStorage.
 * To migrate to a shared backend/database later, replace only the implementations inside this object.
 */
export const storageService = {
  initialize() {
    const alreadyInit = localStorage.getItem(KEYS.initialized);
    if (!alreadyInit) {
      LEGACY_KEYS.forEach((key) => {
        try {
          localStorage.removeItem(key);
        } catch {
          // ignore storage cleanup errors
        }
      });
      safeWrite(KEYS.properties, []);
      safeWrite(KEYS.counters, { S: 0, R: 0 });
      safeWrite(KEYS.recentSearches, []);
      safeWrite(KEYS.settings, DEFAULT_SETTINGS);
      localStorage.setItem(KEYS.initialized, '1');
      localStorage.setItem(KEYS.isDemo, '0');
    }
    return this.loadState();
  },

  loadState() {
    const properties = safeRead(KEYS.properties, []);
    const rawCounters = safeRead(KEYS.counters, { S: 0, R: 0 });
    const counters = reconcileCounters(properties, rawCounters);
    if (counters.S !== rawCounters.S || counters.R !== rawCounters.R) {
      safeWrite(KEYS.counters, counters);
    }
    const recentSearches = safeRead(KEYS.recentSearches, []);
    const savedSettings = safeRead(KEYS.settings, {});
    const settings = { ...DEFAULT_SETTINGS, ...savedSettings };
    const isDemo = localStorage.getItem(KEYS.isDemo) === '1';
    return { properties, counters, recentSearches, settings, isDemo };
  },

  saveProperties(properties) {
    return safeWrite(KEYS.properties, properties);
  },

  saveCounters(counters) {
    return safeWrite(KEYS.counters, counters);
  },

  saveRecentSearches(codes) {
    return safeWrite(KEYS.recentSearches, codes.slice(0, 12));
  },

  saveSettings(settings) {
    return safeWrite(KEYS.settings, settings);
  },

  dismissDemoBanner() {
    localStorage.setItem(KEYS.isDemo, '0');
  },

  peekNextCode(category, counters, properties = []) {
    const prefix = category === 'Rental' ? 'R' : 'S';
    const reconciled = reconcileCounters(properties, counters);
    return formatCode(prefix, (reconciled[prefix] || 0) + 1);
  },

  allocateNextCode(category, counters, properties = []) {
    const prefix = category === 'Rental' ? 'R' : 'S';
    const reconciled = reconcileCounters(properties, counters);
    const nextNum = (reconciled[prefix] || 0) + 1;
    const nextCounters = { ...reconciled, [prefix]: nextNum };
    return { code: formatCode(prefix, nextNum), counters: nextCounters };
  },

  clearAllAndResetCounters() {
    const r1 = safeWrite(KEYS.properties, []);
    const r2 = safeWrite(KEYS.counters, { S: 0, R: 0 });
    const r3 = safeWrite(KEYS.recentSearches, []);
    localStorage.setItem(KEYS.isDemo, '0');
    return r1.ok && r2.ok && r3.ok
      ? { ok: true }
      : { ok: false, error: r1.error || r2.error || r3.error };
  },

  restoreDemoData() {
    const r1 = safeWrite(KEYS.properties, SEED_PROPERTIES);
    const r2 = safeWrite(KEYS.counters, SEED_COUNTERS);
    const r3 = safeWrite(KEYS.recentSearches, ['S001', 'R001']);
    localStorage.setItem(KEYS.isDemo, '1');
    return r1.ok && r2.ok && r3.ok
      ? { ok: true }
      : { ok: false, error: r1.error || r2.error || r3.error };
  },

  getStorageUsage() {
    let bytes = 0;
    try {
      for (const k of Object.values(KEYS)) {
        const val = localStorage.getItem(k);
        if (val) bytes += (k.length + val.length) * 2; // UTF-16 approx bytes
      }
    } catch {
      return { kb: 0, mb: 0, pct: 0, limitMb: 5 };
    }
    const kb = Math.round(bytes / 1024);
    const limitBytes = 5 * 1024 * 1024;
    const pct = Math.min(100, Math.round((bytes / limitBytes) * 100));
    return { kb, mb: +(bytes / (1024 * 1024)).toFixed(2), pct, limitMb: 5 };
  },

  validatePropertyRecord(record) {
    if (!record || typeof record !== 'object') {
      return { valid: false, error: 'Record must be an object.' };
    }
    const code = normalizeCode(record.code);
    if (!code || !/^[SR]\d+$/.test(code)) {
      return { valid: false, error: `Invalid property code "${record.code}". Expected S001 / R001 format.` };
    }
    if (record.category !== 'Sale' && record.category !== 'Rental') {
      return { valid: false, error: `${code}: Category must be "Sale" or "Rental".` };
    }
    const expectedPrefix = record.category === 'Sale' ? 'S' : 'R';
    if (!code.startsWith(expectedPrefix)) {
      return { valid: false, error: `${code}: Code prefix must match category (${record.category}).` };
    }
    if (record.status && !PROPERTY_STATUSES.includes(record.status)) {
      return { valid: false, error: `${code}: Invalid status "${record.status}".` };
    }
    if (!record.title || String(record.title).trim().length === 0) {
      return { valid: false, error: `${code}: Missing property title.` };
    }
    return {
      valid: true,
      normalized: {
        ...record,
        code,
        status: record.status || 'Available',
        propertyType: record.propertyType || 'Flat / Apartment',
        dateAdded: record.dateAdded || new Date().toISOString(),
        updatedAt: record.updatedAt || record.dateAdded || new Date().toISOString(),
        details: {
          configuration: '',
          carpetArea: 0,
          builtUpArea: 0,
          plotArea: 0,
          floor: '',
          totalFloors: '',
          flatsPerFloor: '',
          furnishingStatus: 'Unfurnished',
          ageOfProperty: '',
          facing: '',
          parking: 'None',
          bathrooms: 0,
          balconies: 0,
          amenities: [],
          ...(record.details || {}),
        },
        location: {
          address: '',
          locality: '',
          area: '',
          city: '',
          landmark: '',
          googleMapsLink: '',
          ...(record.location || {}),
        },
        financials: {
          askingPrice: 0,
          negotiable: 'Yes',
          pricePerSqFt: 0,
          monthlyRent: 0,
          securityDeposit: 0,
          maintenanceCharges: 0,
          ...(record.financials || {}),
        },
        owner: {
          name: '',
          phone: '',
          alternatePhone: '',
          brokerDetails: '',
          ownershipType: 'Freehold',
          ...(record.owner || {}),
        },
        inquiryPhone: record.inquiryPhone || '',
        media: {
          photos: [],
          videos: [],
          floorPlans: [],
          documents: [],
          instagramReelUrl: '',
          ...(record.media || {}),
        },
        notes: record.notes || '',
      },
    };
  },

  buildExportJSON({ properties, counters, settings }) {
    return JSON.stringify(
      {
        app: 'PropCode',
        schemaVersion: SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        counters: reconcileCounters(properties, counters),
        count: properties.length,
        settings: settings || undefined,
        properties,
      },
      null,
      2
    );
  },

  parseAndValidateImportJSON(rawText, existingProperties = []) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return { ok: false, error: 'Invalid JSON file. Could not parse contents.' };
    }

    const list = Array.isArray(parsed) ? parsed : parsed?.properties;
    if (!Array.isArray(list)) {
      return { ok: false, error: 'JSON file must contain a "properties" array.' };
    }

    const seenInFile = new Set();
    const existingSet = new Set(existingProperties.map((p) => normalizeCode(p.code)));
    const validRecords = [];
    const errors = [];
    const duplicatesInExisting = [];

    for (let i = 0; i < list.length; i += 1) {
      const check = this.validatePropertyRecord(list[i]);
      if (!check.valid) {
        errors.push(`Row ${i + 1}: ${check.error}`);
        continue;
      }
      const code = check.normalized.code;
      if (seenInFile.has(code)) {
        errors.push(`Row ${i + 1}: Duplicate property code "${code}" inside the import file.`);
        continue;
      }
      seenInFile.add(code);
      if (existingSet.has(code)) {
        duplicatesInExisting.push(code);
      }
      validRecords.push(check.normalized);
    }

    const importedCounters =
      parsed && !Array.isArray(parsed) && parsed.counters
        ? reconcileCounters(validRecords, parsed.counters)
        : reconcileCounters(validRecords, { S: 0, R: 0 });

    return {
      ok: validRecords.length > 0 && errors.length === 0,
      partialOk: validRecords.length > 0,
      records: validRecords,
      errors,
      duplicatesInExisting,
      counters: importedCounters,
      exportedAt: !Array.isArray(parsed) ? parsed?.exportedAt : null,
      totalInFile: list.length,
    };
  },

  buildExportCSV(properties) {
    const headers = [
      'Property Code',
      'Category',
      'Status',
      'Property Type',
      'Title',
      'Configuration',
      'Carpet Area (sq.ft)',
      'Built-up Area (sq.ft)',
      'Plot Area (sq.ft)',
      'Floor',
      'Total Floors',
      'Furnishing',
      'Facing',
      'Parking',
      'Bathrooms',
      'Balconies',
      'Age of Property',
      'Locality',
      'Area',
      'City',
      'Address',
      'Landmark',
      'Asking Price (INR)',
      'Price/Sq.Ft',
      'Monthly Rent (INR)',
      'Security Deposit (INR)',
      'Maintenance (INR)',
      'Negotiable',
      'Owner Name',
      'Owner Phone',
      'Alternate Phone',
      'Ownership Type',
      'Broker Details',
      'Instagram Reel URL',
      'Google Maps Link',
      'Amenities',
      'Notes',
      'Date Added',
      'Last Updated',
    ];

    const rows = properties.map((p) => [
      p.code,
      p.category,
      p.status,
      p.propertyType,
      p.title,
      p.details?.configuration || '',
      p.details?.carpetArea || '',
      p.details?.builtUpArea || '',
      p.details?.plotArea || '',
      p.details?.floor || '',
      p.details?.totalFloors || '',
      p.details?.furnishingStatus || '',
      p.details?.facing || '',
      p.details?.parking || '',
      p.details?.bathrooms ?? '',
      p.details?.balconies ?? '',
      p.details?.ageOfProperty || '',
      p.location?.locality || '',
      p.location?.area || '',
      p.location?.city || '',
      p.location?.address || '',
      p.location?.landmark || '',
      p.category === 'Sale' ? p.financials?.askingPrice || '' : '',
      p.category === 'Sale' ? p.financials?.pricePerSqFt || '' : '',
      p.category === 'Rental' ? p.financials?.monthlyRent || '' : '',
      p.category === 'Rental' ? p.financials?.securityDeposit || '' : '',
      p.category === 'Rental' ? p.financials?.maintenanceCharges || '' : '',
      p.financials?.negotiable || '',
      p.owner?.name || '',
      p.owner?.phone || '',
      p.owner?.alternatePhone || '',
      p.owner?.ownershipType || '',
      p.owner?.brokerDetails || '',
      p.media?.instagramReelUrl || '',
      p.location?.googleMapsLink || '',
      (p.details?.amenities || []).join('; '),
      p.notes || '',
      p.dateAdded || '',
      p.updatedAt || '',
    ]);

    return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  },
};
