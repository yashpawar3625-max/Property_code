import React, { useState } from 'react';
import { Save, RotateCcw, MapPin, ShieldCheck, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_NEARBY_CLUSTERS, DEFAULT_SETTINGS, MATCH_WEIGHTS } from '../constants';

export default function SettingsPage() {
  const { settings, updateSettings, counters } = useApp();

  const [agencyName, setAgencyName] = useState(settings.agencyName || DEFAULT_SETTINGS.agencyName);
  const [agencyTagline, setAgencyTagline] = useState(settings.agencyTagline || DEFAULT_SETTINGS.agencyTagline);
  const [agencyPhone, setAgencyPhone] = useState(settings.agencyPhone || DEFAULT_SETTINGS.agencyPhone);
  const [defaultCity, setDefaultCity] = useState(settings.defaultCity || 'Nashik');
  const [defaultViewMode, setDefaultViewMode] = useState(settings.defaultViewMode || 'table');
  const [minMatchScore, setMinMatchScore] = useState(settings.minMatchScore ?? 30);
  const [showPrintOwnerDefault, setShowPrintOwnerDefault] = useState(settings.showPrintOwnerDefault ?? true);
  const [clustersText, setClustersText] = useState(
    (settings.nearbyClusters || DEFAULT_NEARBY_CLUSTERS).map((g) => g.join(', ')).join('\n')
  );

  const handleSave = (e) => {
    e.preventDefault();
    const nearbyClusters = clustersText
      .split('\n')
      .map((line) =>
        line
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
      .filter((group) => group.length > 0);

    updateSettings({
      agencyName: agencyName.trim() || DEFAULT_SETTINGS.agencyName,
      agencyTagline: agencyTagline.trim(),
      agencyPhone: agencyPhone.trim(),
      defaultCity: defaultCity.trim() || 'Nashik',
      defaultViewMode,
      minMatchScore: Math.max(0, Math.min(90, Number(minMatchScore) || 30)),
      showPrintOwnerDefault,
      nearbyClusters: nearbyClusters.length > 0 ? nearbyClusters : DEFAULT_NEARBY_CLUSTERS,
    });
  };

  const handleResetClusters = () => {
    setClustersText(DEFAULT_NEARBY_CLUSTERS.map((g) => g.join(', ')).join('\n'));
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Settings</h1>
        <p className="text-sm text-slate-500">
          Customize your agency profile, display preferences, and nearby locality matching rules.
        </p>
      </div>

      {/* Agency Profile */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
          Agency &amp; Print Sheet Branding
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Agency / Team Name">
            <input
              type="text"
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Contact Phone (printed on sheets)">
            <input
              type="text"
              value={agencyPhone}
              onChange={(e) => setAgencyPhone(e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Tagline">
            <input
              type="text"
              value={agencyTagline}
              onChange={(e) => setAgencyTagline(e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Default City (for new properties)">
            <input
              type="text"
              value={defaultCity}
              onChange={(e) => setDefaultCity(e.target.value)}
              className={inputCls}
            />
          </Field>
        </div>
      </section>

      {/* Display & Matching Preferences */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
          Display &amp; Matching Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Default Properties View">
            <select
              value={defaultViewMode}
              onChange={(e) => setDefaultViewMode(e.target.value)}
              className={inputCls}
            >
              <option value="table">Table View</option>
              <option value="cards">Card Grid View</option>
            </select>
          </Field>

          <Field label="Minimum Similarity Score for Recommendations (%)">
            <input
              type="number"
              min="0"
              max="90"
              value={minMatchScore}
              onChange={(e) => setMinMatchScore(e.target.value)}
              className={inputCls}
            />
            <span className="text-[11px] text-slate-500">
              Properties scoring below this threshold won&apos;t be recommended as alternatives.
            </span>
          </Field>
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={showPrintOwnerDefault}
            onChange={(e) => setShowPrintOwnerDefault(e.target.checked)}
            className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          Include owner contact info by default when printing property sheets
        </label>

        {/* Transparent matching weights display */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Layers className="w-4 h-4 text-teal-600" />
            Active Matching Algorithm Weights
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
            <WeightPill label="Location" weight={MATCH_WEIGHTS.location} />
            <WeightPill label="Property Type" weight={MATCH_WEIGHTS.propertyType} />
            <WeightPill label="Configuration" weight={MATCH_WEIGHTS.configuration} />
            <WeightPill label="Budget" weight={MATCH_WEIGHTS.budget} />
            <WeightPill label="Area" weight={MATCH_WEIGHTS.area} />
            <WeightPill label="Furnish & Amen." weight={MATCH_WEIGHTS.furnishingAmenities} />
          </div>
          <p className="text-[11px] text-slate-500">
            Category (Sale vs. Rental) is always a mandatory match, and only <strong>Available</strong> properties are ever recommended.
          </p>
        </div>
      </section>

      {/* Nearby Localities Editor */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">Nearby Locality Groups</h2>
          </div>
          <button
            type="button"
            onClick={handleResetClusters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore Default Groups
          </button>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          List nearby localities on the same line, separated by commas. The matching engine treats localities on the same line as &ldquo;nearby&rdquo; when scoring alternatives.
        </p>
        <textarea
          rows={6}
          value={clustersText}
          onChange={(e) => setClustersText(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
      </section>

      {/* System / Architecture Info */}
      <section className="bg-slate-900 text-slate-200 rounded-2xl p-6 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <ShieldCheck className="w-4 h-4 text-teal-400" />
          Storage &amp; Code Sequence Summary
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          This application runs 100% client-side with zero external databases, zero paid AI APIs, and modular local storage (<code className="text-teal-300">src/services/storage.js</code>) designed so you can plug in a shared backend API later without rebuilding the UI.
        </p>
        <div className="pt-2 flex flex-wrap gap-4 text-xs font-mono text-teal-300">
          <span>Highest Sale Code Issued: S{String(counters.S || 0).padStart(3, '0')}</span>
          <span>Highest Rental Code Issued: R{String(counters.R || 0).padStart(3, '0')}</span>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition-colors"
        >
          <Save className="w-4 h-4" />
          Save Settings
        </button>
      </div>
    </form>
  );
}

const inputCls =
  'w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500';

function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      {children}
    </div>
  );
}

function WeightPill({ label, weight }) {
  return (
    <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-center">
      <div className="text-base font-extrabold text-slate-900 tabular-nums">{weight}%</div>
      <div className="text-[11px] text-slate-500 truncate">{label}</div>
    </div>
  );
}
