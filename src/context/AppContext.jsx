import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { storageService } from '../services/storage';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { supabaseStorageService } from '../services/supabaseStorage';
import { computePricePerSqFt, normalizeCode, parseCode } from '../utils/format';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const initialLocal = useMemo(() => storageService.initialize(), []);

  const [properties, setProperties] = useState(
    isSupabaseConfigured ? [] : initialLocal.properties
  );
  const [counters, setCounters] = useState(
    isSupabaseConfigured ? { S: 0, R: 0 } : initialLocal.counters
  );
  const [recentSearches, setRecentSearches] = useState(initialLocal.recentSearches);
  const [settings, setSettings] = useState(initialLocal.settings);
  const [isDemo, setIsDemo] = useState(isSupabaseConfigured ? false : initialLocal.isDemo);
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [syncError, setSyncError] = useState('');
  const [toasts, setToasts] = useState([]);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('propcode_theme_v1') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('propcode_theme_v1', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const storageMode = isSupabaseConfigured ? 'supabase' : 'local';

  const notify = useCallback((message, type = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshFromCloud = useCallback(async ({ silent = false } = {}) => {
    if (!isSupabaseConfigured) return;
    if (!silent) setIsLoading(true);
    try {
      const data = await supabaseStorageService.fetchAll();
      setProperties(data.properties);
      setCounters(data.counters);
      setSettings(data.settings);
      setSyncError('');
    } catch (err) {
      const msg = err?.message || 'Failed to sync with Supabase.';
      setSyncError(msg);
      if (!silent) notify(msg, 'error');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [notify]);

  // Initial load + Realtime sync when Supabase is configured
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    refreshFromCloud();
    const unsubscribe = supabaseStorageService.subscribeToChanges(() => {
      refreshFromCloud({ silent: true });
    });
    return () => unsubscribe();
  }, [refreshFromCloud]);

  // Hash-based routing for instant static hosting compatibility
  const parseHash = useCallback(() => {
    const raw = window.location.hash.replace(/^#/, '') || '/';
    const [pathPart, queryPart = ''] = raw.split('?');
    const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
    const params = new URLSearchParams(queryPart);
    return { path, params, raw };
  }, []);

  const [route, setRoute] = useState(parseHash);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [parseHash]);

  const navigate = useCallback((to) => {
    const normalized = to.startsWith('#') ? to : `#${to.startsWith('/') ? to : `/${to}`}`;
    if (window.location.hash === normalized) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.location.hash = normalized;
    window.scrollTo({ top: 0 });
  }, []);

  // Global keyboard shortcut: '/' or Cmd/Ctrl+K jumps to Search Property
  useEffect(() => {
    const handleKey = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      const isEditable =
        tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        navigate('/search');
        window.setTimeout(() => {
          document.getElementById('instant-code-search-input')?.focus();
        }, 60);
      } else if (e.key === '/' && !isEditable) {
        e.preventDefault();
        navigate('/search');
        window.setTimeout(() => {
          document.getElementById('instant-code-search-input')?.focus();
        }, 60);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [navigate]);

  const getNextCodePreview = useCallback(
    (category) => storageService.peekNextCode(category, counters, properties),
    [counters, properties]
  );

  const addProperty = useCallback(
    async (formData) => {
      const now = new Date().toISOString();
      const pricePerSqFt =
        formData.category === 'Sale'
          ? computePricePerSqFt(
              formData.financials?.askingPrice,
              formData.details?.carpetArea,
              formData.details?.builtUpArea,
              formData.details?.plotArea,
              formData.propertyType
            )
          : 0;

      if (isSupabaseConfigured) {
        const alloc = await supabaseStorageService.allocateCode(formData.category);
        if (!alloc.ok) {
          notify(alloc.error, 'error');
          return { ok: false, error: alloc.error };
        }
        const code = alloc.code;
        const record = {
          ...formData,
          code,
          dateAdded: now,
          updatedAt: now,
          financials: {
            ...formData.financials,
            pricePerSqFt,
          },
        };
        const saved = await supabaseStorageService.upsertProperty(record);
        if (!saved.ok) {
          notify(saved.error, 'error');
          return { ok: false, error: saved.error };
        }
        const parsed = parseCode(code);
        setProperties((prev) => [record, ...prev.filter((p) => p.code !== code)]);
        if (parsed) {
          setCounters((prev) => ({
            ...prev,
            [parsed.prefix]: Math.max(prev[parsed.prefix] || 0, parsed.num),
          }));
        }
        notify(`Property ${code} saved to Supabase.`);
        return { ok: true, property: record };
      }

      const { code, counters: nextCounters } = storageService.allocateNextCode(
        formData.category,
        counters,
        properties
      );
      const record = {
        ...formData,
        code,
        dateAdded: now,
        updatedAt: now,
        financials: {
          ...formData.financials,
          pricePerSqFt,
        },
      };

      const nextList = [record, ...properties];
      const savedProps = storageService.saveProperties(nextList);
      if (!savedProps.ok) {
        notify(savedProps.error, 'error');
        return { ok: false, error: savedProps.error };
      }
      storageService.saveCounters(nextCounters);
      setProperties(nextList);
      setCounters(nextCounters);
      notify(`Property ${code} added successfully.`);
      return { ok: true, property: record };
    },
    [counters, properties, notify]
  );

  const updateProperty = useCallback(
    async (code, formData) => {
      const targetCode = normalizeCode(code);
      const now = new Date().toISOString();
      const pricePerSqFt =
        formData.category === 'Sale'
          ? computePricePerSqFt(
              formData.financials?.askingPrice,
              formData.details?.carpetArea,
              formData.details?.builtUpArea,
              formData.details?.plotArea,
              formData.propertyType
            )
          : 0;

      const existing = properties.find((p) => p.code === targetCode);
      if (!existing) {
        notify(`Property ${targetCode} not found.`, 'error');
        return { ok: false, error: 'Property not found.' };
      }

      const updatedRecord = {
        ...existing,
        ...formData,
        code: existing.code,
        category: existing.category,
        dateAdded: existing.dateAdded,
        updatedAt: now,
        financials: {
          ...existing.financials,
          ...formData.financials,
          pricePerSqFt,
        },
      };

      if (isSupabaseConfigured) {
        const saved = await supabaseStorageService.upsertProperty(updatedRecord);
        if (!saved.ok) {
          notify(saved.error, 'error');
          return { ok: false, error: saved.error };
        }
        setProperties((prev) => prev.map((p) => (p.code === targetCode ? updatedRecord : p)));
        notify(`Property ${targetCode} updated.`);
        return { ok: true, property: updatedRecord };
      }

      const nextList = properties.map((p) => (p.code === targetCode ? updatedRecord : p));
      const saved = storageService.saveProperties(nextList);
      if (!saved.ok) {
        notify(saved.error, 'error');
        return { ok: false, error: saved.error };
      }
      setProperties(nextList);
      notify(`Property ${targetCode} updated.`);
      return { ok: true, property: updatedRecord };
    },
    [properties, notify]
  );

  const updatePropertyStatus = useCallback(
    async (code, newStatus) => {
      const targetCode = normalizeCode(code);
      const existing = properties.find((p) => p.code === targetCode);
      if (!existing) return;
      const now = new Date().toISOString();
      const updatedRecord = { ...existing, status: newStatus, updatedAt: now };

      if (isSupabaseConfigured) {
        const saved = await supabaseStorageService.upsertProperty(updatedRecord);
        if (!saved.ok) {
          notify(saved.error, 'error');
          return;
        }
        setProperties((prev) => prev.map((p) => (p.code === targetCode ? updatedRecord : p)));
        notify(`${targetCode} marked as ${newStatus}.`);
        return;
      }

      const nextList = properties.map((p) => (p.code === targetCode ? updatedRecord : p));
      const saved = storageService.saveProperties(nextList);
      if (!saved.ok) {
        notify(saved.error, 'error');
        return;
      }
      setProperties(nextList);
      notify(`${targetCode} marked as ${newStatus}.`);
    },
    [properties, notify]
  );

  const deleteProperty = useCallback(
    async (code) => {
      const targetCode = normalizeCode(code);

      if (isSupabaseConfigured) {
        const saved = await supabaseStorageService.deleteProperty(targetCode);
        if (!saved.ok) {
          notify(saved.error, 'error');
          return;
        }
        setProperties((prev) => prev.filter((p) => p.code !== targetCode));
        const nextRecent = recentSearches.filter((c) => c !== targetCode);
        setRecentSearches(nextRecent);
        storageService.saveRecentSearches(nextRecent);
        notify(`Property ${targetCode} deleted. Code will not be reused.`, 'info');
        return;
      }

      const nextList = properties.filter((p) => p.code !== targetCode);
      const saved = storageService.saveProperties(nextList);
      if (!saved.ok) {
        notify(saved.error, 'error');
        return;
      }
      setProperties(nextList);
      const nextRecent = recentSearches.filter((c) => c !== targetCode);
      setRecentSearches(nextRecent);
      storageService.saveRecentSearches(nextRecent);
      notify(`Property ${targetCode} deleted. Code will not be reused.`, 'info');
    },
    [properties, recentSearches, notify]
  );

  const recordRecentSearch = useCallback((code) => {
    const clean = normalizeCode(code);
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((c) => c !== clean)].slice(0, 10);
      storageService.saveRecentSearches(next);
      return next;
    });
  }, []);

  const findByCode = useCallback(
    (rawCode) => {
      const clean = normalizeCode(rawCode);
      if (!clean) return null;
      return properties.find((p) => normalizeCode(p.code) === clean) || null;
    },
    [properties]
  );

  const updateSettings = useCallback(
    async (nextSettings) => {
      const merged = { ...settings, ...nextSettings };
      if (isSupabaseConfigured) {
        const saved = await supabaseStorageService.saveSettings(merged);
        if (!saved.ok) {
          notify(saved.error, 'error');
          return;
        }
        setSettings(merged);
        notify('Settings saved to Supabase.');
        return;
      }

      const saved = storageService.saveSettings(merged);
      if (!saved.ok) {
        notify(saved.error, 'error');
        return;
      }
      setSettings(merged);
      notify('Settings saved.');
    },
    [settings, notify]
  );

  const replaceInventory = useCallback(
    async (records, importedCounters) => {
      const nextCounters = {
        S: Math.max(counters.S || 0, importedCounters?.S || 0),
        R: Math.max(counters.R || 0, importedCounters?.R || 0),
      };

      if (isSupabaseConfigured) {
        const res = await supabaseStorageService.replaceInventory(records, nextCounters);
        if (!res.ok) {
          notify(res.error, 'error');
          return { ok: false };
        }
        setProperties(records);
        setCounters(nextCounters);
        const validCodes = new Set(records.map((r) => r.code));
        const nextRecent = recentSearches.filter((c) => validCodes.has(c));
        setRecentSearches(nextRecent);
        storageService.saveRecentSearches(nextRecent);
        notify(`Imported ${records.length} properties to Supabase.`);
        return { ok: true };
      }

      const savedProps = storageService.saveProperties(records);
      if (!savedProps.ok) {
        notify(savedProps.error, 'error');
        return { ok: false };
      }
      storageService.saveCounters(nextCounters);
      setProperties(records);
      setCounters(nextCounters);
      setIsDemo(false);
      storageService.dismissDemoBanner();
      const validCodes = new Set(records.map((r) => r.code));
      const nextRecent = recentSearches.filter((c) => validCodes.has(c));
      setRecentSearches(nextRecent);
      storageService.saveRecentSearches(nextRecent);
      notify(`Imported ${records.length} properties (inventory replaced).`);
      return { ok: true };
    },
    [counters, recentSearches, notify]
  );

  const mergeInventory = useCallback(
    async (records, importedCounters) => {
      const existingCodes = new Set(properties.map((p) => normalizeCode(p.code)));
      const newRecords = records.filter((r) => !existingCodes.has(normalizeCode(r.code)));
      const nextCounters = {
        S: Math.max(counters.S || 0, importedCounters?.S || 0),
        R: Math.max(counters.R || 0, importedCounters?.R || 0),
      };

      if (isSupabaseConfigured) {
        const res = await supabaseStorageService.insertBatch(newRecords, nextCounters);
        if (!res.ok) {
          notify(res.error, 'error');
          return { ok: false, added: 0, skipped: records.length };
        }
        setProperties((prev) => [...newRecords, ...prev]);
        setCounters(nextCounters);
        notify(
          `Merged ${newRecords.length} new properties to Supabase (${
            records.length - newRecords.length
          } duplicates skipped).`
        );
        return { ok: true, added: newRecords.length, skipped: records.length - newRecords.length };
      }

      const merged = [...newRecords, ...properties];
      const savedProps = storageService.saveProperties(merged);
      if (!savedProps.ok) {
        notify(savedProps.error, 'error');
        return { ok: false, added: 0, skipped: records.length };
      }
      storageService.saveCounters(nextCounters);
      setProperties(merged);
      setCounters(nextCounters);
      setIsDemo(false);
      storageService.dismissDemoBanner();
      notify(
        `Merged ${newRecords.length} new properties (${
          records.length - newRecords.length
        } duplicates skipped).`
      );
      return { ok: true, added: newRecords.length, skipped: records.length - newRecords.length };
    },
    [properties, counters, notify]
  );

  const clearAllInventory = useCallback(async () => {
    if (isSupabaseConfigured) {
      const res = await supabaseStorageService.clearAllAndResetCounters();
      if (!res.ok) {
        notify(res.error, 'error');
        return;
      }
      setProperties([]);
      setCounters({ S: 0, R: 0 });
      setRecentSearches([]);
      storageService.saveRecentSearches([]);
      notify('Cloud inventory cleared. Next codes reset to S001 and R001.', 'info');
      return;
    }

    const res = storageService.clearAllAndResetCounters();
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    setProperties([]);
    setCounters({ S: 0, R: 0 });
    setRecentSearches([]);
    setIsDemo(false);
    notify('Inventory cleared. Next codes reset to S001 and R001.', 'info');
  }, [notify]);

  const restoreDemoInventory = useCallback(async () => {
    if (isSupabaseConfigured) {
      const { SEED_PROPERTIES, SEED_COUNTERS } = await import('../data/seedData');
      const res = await supabaseStorageService.replaceInventory(SEED_PROPERTIES, SEED_COUNTERS);
      if (!res.ok) {
        notify(res.error, 'error');
        return;
      }
      setProperties(SEED_PROPERTIES);
      setCounters(SEED_COUNTERS);
      notify('Sample demo inventory loaded into Supabase.');
      return;
    }

    const res = storageService.restoreDemoData();
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    const fresh = storageService.loadState();
    setProperties(fresh.properties);
    setCounters(fresh.counters);
    setRecentSearches(fresh.recentSearches);
    setIsDemo(true);
    notify('Sample demo inventory loaded.');
  }, [notify]);

  const dismissDemoBanner = useCallback(() => {
    storageService.dismissDemoBanner();
    setIsDemo(false);
  }, []);

  const stats = useMemo(() => {
    let availableSale = 0;
    let availableRent = 0;
    let sold = 0;
    let rented = 0;
    let inactive = 0;
    for (const p of properties) {
      if (p.status === 'Sold') sold += 1;
      else if (p.status === 'Rented') rented += 1;
      else if (p.status === 'Inactive') inactive += 1;
      else if (p.category === 'Sale') availableSale += 1;
      else if (p.category === 'Rental') availableRent += 1;
    }
    return {
      total: properties.length,
      availableSale,
      availableRent,
      sold,
      rented,
      inactive,
    };
  }, [properties]);

  const knownLocalities = useMemo(() => {
    const set = new Set();
    for (const p of properties) {
      if (p.location?.locality) set.add(p.location.locality.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [properties]);

  const value = {
    properties,
    counters,
    recentSearches,
    settings,
    isDemo,
    storageMode,
    isLoading,
    syncError,
    refreshFromCloud,
    theme,
    toggleTheme,
    stats,
    knownLocalities,
    route,
    navigate,
    toasts,
    notify,
    dismissToast,
    getNextCodePreview,
    addProperty,
    updateProperty,
    updatePropertyStatus,
    deleteProperty,
    recordRecentSearch,
    findByCode,
    updateSettings,
    replaceInventory,
    mergeInventory,
    clearAllInventory,
    restoreDemoInventory,
    dismissDemoBanner,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
