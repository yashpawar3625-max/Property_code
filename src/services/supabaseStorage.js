import { DEFAULT_SETTINGS } from '../constants';
import { parseCode } from '../utils/format';
import { supabase } from './supabaseClient';

function toRow(record) {
  return {
    code: record.code,
    category: record.category,
    property_type: record.propertyType || 'Flat / Apartment',
    title: record.title || record.code,
    status: record.status || 'Available',
    date_added: record.dateAdded || new Date().toISOString(),
    updated_at: record.updatedAt || new Date().toISOString(),
    data: record,
  };
}

function fromRow(row) {
  const base = row?.data && typeof row.data === 'object' ? row.data : {};
  return {
    ...base,
    code: row.code,
    category: row.category || base.category,
    propertyType: row.property_type || base.propertyType || 'Flat / Apartment',
    title: row.title || base.title || row.code,
    status: row.status || base.status || 'Available',
    dateAdded: row.date_added || base.dateAdded,
    updatedAt: row.updated_at || base.updatedAt,
  };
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

function friendlyError(err, fallback = 'Supabase request failed.') {
  if (!err) return fallback;
  const msg = err.message || String(err);
  if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
    return 'Cannot reach Supabase. Check your internet connection and VITE_SUPABASE_URL.';
  }
  if (msg.includes('relation') && msg.includes('does not exist')) {
    return 'Supabase tables not found. Run supabase/schema.sql in your Supabase SQL Editor first.';
  }
  return msg || fallback;
}

export const supabaseStorageService = {
  async fetchAll() {
    const [propsRes, countersRes, settingsRes] = await Promise.all([
      supabase.from('properties').select('*').order('date_added', { ascending: false }),
      supabase.from('app_counters').select('*'),
      supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (propsRes.error) throw new Error(friendlyError(propsRes.error));
    if (countersRes.error) throw new Error(friendlyError(countersRes.error));
    if (settingsRes.error) throw new Error(friendlyError(settingsRes.error));

    const properties = (propsRes.data || []).map(fromRow);
    const rawCounters = { S: 0, R: 0 };
    for (const row of countersRes.data || []) {
      if (row.prefix === 'S' || row.prefix === 'R') {
        rawCounters[row.prefix] = Number(row.last_number) || 0;
      }
    }
    const counters = reconcileCounters(properties, rawCounters);
    const savedSettings = settingsRes.data?.settings || {};
    const settings = { ...DEFAULT_SETTINGS, ...savedSettings };

    return { properties, counters, settings };
  },

  async allocateCode(category) {
    const { data, error } = await supabase.rpc('allocate_property_code', {
      p_category: category,
    });
    if (error) {
      return { ok: false, error: friendlyError(error, 'Failed to allocate property code.') };
    }
    return { ok: true, code: data };
  },

  async upsertProperty(record) {
    const { error } = await supabase
      .from('properties')
      .upsert(toRow(record), { onConflict: 'code' });
    if (error) {
      return { ok: false, error: friendlyError(error, 'Failed to save property.') };
    }
    return { ok: true };
  },

  async deleteProperty(code) {
    const { error } = await supabase.from('properties').delete().eq('code', code);
    if (error) {
      return { ok: false, error: friendlyError(error, 'Failed to delete property.') };
    }
    return { ok: true };
  },

  async saveSettings(settings) {
    const { error } = await supabase.from('app_settings').upsert(
      {
        id: 1,
        settings,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) {
      return { ok: false, error: friendlyError(error, 'Failed to save settings.') };
    }
    return { ok: true };
  },

  async bumpCounters(counters) {
    const { error } = await supabase.rpc('bump_counters', {
      p_s: Number(counters?.S) || 0,
      p_r: Number(counters?.R) || 0,
    });
    if (error) {
      return { ok: false, error: friendlyError(error, 'Failed to update counters.') };
    }
    return { ok: true };
  },

  async replaceInventory(records, nextCounters) {
    // Delete existing rows then insert in chunks
    const delRes = await supabase.from('properties').delete().neq('code', '');
    if (delRes.error) {
      return { ok: false, error: friendlyError(delRes.error, 'Failed to clear existing properties.') };
    }

    const rows = records.map(toRow);
    const chunkSize = 100;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const insRes = await supabase.from('properties').insert(chunk);
      if (insRes.error) {
        return { ok: false, error: friendlyError(insRes.error, 'Failed to import properties.') };
      }
    }

    if (nextCounters) {
      await this.bumpCounters(nextCounters);
    }
    return { ok: true };
  },

  async insertBatch(records, nextCounters) {
    if (records.length > 0) {
      const rows = records.map(toRow);
      const chunkSize = 100;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        const { error } = await supabase
          .from('properties')
          .upsert(chunk, { onConflict: 'code', ignoreDuplicates: true });
        if (error) {
          return { ok: false, error: friendlyError(error, 'Failed to merge properties.') };
        }
      }
    }
    if (nextCounters) {
      await this.bumpCounters(nextCounters);
    }
    return { ok: true };
  },

  async clearAllAndResetCounters() {
    const delRes = await supabase.from('properties').delete().neq('code', '');
    if (delRes.error) {
      return { ok: false, error: friendlyError(delRes.error, 'Failed to clear properties.') };
    }
    const cRes = await supabase
      .from('app_counters')
      .upsert(
        [
          { prefix: 'S', last_number: 0 },
          { prefix: 'R', last_number: 0 },
        ],
        { onConflict: 'prefix' }
      );
    if (cRes.error) {
      return { ok: false, error: friendlyError(cRes.error, 'Failed to reset counters.') };
    }
    return { ok: true };
  },

  subscribeToChanges(onChange) {
    const channel = supabase
      .channel('propcode-properties-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'properties' },
        () => {
          onChange();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
