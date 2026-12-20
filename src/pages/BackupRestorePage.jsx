import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Upload,
  FileSpreadsheet,
  HardDrive,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Database,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { storageService } from '../services/storage';
import ConfirmModal from '../components/ConfirmModal';
import { formatCode, formatDateTime } from '../utils/format';

export default function BackupRestorePage() {
  const {
    properties,
    counters,
    settings,
    notify,
    replaceInventory,
    mergeInventory,
    clearAllInventory,
    restoreDemoInventory,
  } = useApp();

  const fileInputRef = useRef(null);
  const [importPreview, setImportPreview] = useState(null);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmDemoOpen, setConfirmDemoOpen] = useState(false);

  const usage = useMemo(() => storageService.getStorageUsage(), [properties, settings]);

  const triggerDownload = (content, filename, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const json = storageService.buildExportJSON({ properties, counters, settings });
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(json, `propcode-backup-${stamp}.json`, 'application/json');
    notify(`Exported ${properties.length} properties to JSON backup.`);
  };

  const handleExportCSV = () => {
    const csv = storageService.buildExportCSV(properties);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(csv, `propcode-inventory-${stamp}.csv`, 'text/csv;charset=utf-8;');
    notify(`Downloaded CSV report (${properties.length} properties).`);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = storageService.parseAndValidateImportJSON(String(reader.result), properties);
      setImportPreview({ fileName: file.name, ...result });
    };
    reader.onerror = () => {
      notify('Could not read the selected file.', 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmReplace = async () => {
    if (!importPreview?.records?.length) return;
    const res = await replaceInventory(importPreview.records, importPreview.counters);
    if (res?.ok) {
      setImportPreview(null);
    }
    setConfirmReplaceOpen(false);
  };

  const handleMerge = async () => {
    if (!importPreview?.records?.length) return;
    const res = await mergeInventory(importPreview.records, importPreview.counters);
    if (res?.ok) {
      setImportPreview(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Data Backup & Restore</h1>
        <p className="text-sm text-slate-500">
          Export your inventory to JSON backups, restore previously exported files, or download a CSV report.
        </p>
      </div>

      {/* Storage architecture honesty banner */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-950 space-y-1">
          <div className="font-bold">Important Local Storage Notice</div>
          <p className="text-xs leading-relaxed text-amber-900">
            All property records are stored locally in <strong>this browser&apos;s LocalStorage</strong>. Changes do <strong>not</strong> automatically synchronize across devices or other team members. Export a JSON backup regularly to safeguard your inventory or share it with another computer.
          </p>
        </div>
      </div>

      {/* Storage overview card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Database className="w-4 h-4 text-teal-600" />
            Current Inventory
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900 tabular-nums">
            {properties.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Next codes: <code className="font-mono font-bold text-slate-800">{formatCode('S', (counters.S || 0) + 1)}</code> &amp;{' '}
            <code className="font-mono font-bold text-slate-800">{formatCode('R', (counters.R || 0) + 1)}</code>
          </p>
        </div>

        <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <HardDrive className="w-4 h-4 text-blue-600" />
              Estimated Browser Storage Usage
            </div>
            <span className="text-xs font-bold text-slate-800 tabular-nums">
              {usage.kb < 1024 ? `${usage.kb} KB` : `${usage.mb} MB`} / {usage.limitMb} MB ({usage.pct}%)
            </span>
          </div>
          <div className="mt-3 w-full h-3 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                usage.pct > 80 ? 'bg-rose-500' : usage.pct > 55 ? 'bg-amber-500' : 'bg-teal-600'
              }`}
              style={{ width: `${Math.max(2, usage.pct)}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Tip: Keeping high-resolution photos and videos as external URLs keeps backups tiny and instant.
          </p>
        </div>
      </div>

      {/* Export Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Download className="w-5 h-5" />
            </div>
            <h2 className="mt-3 text-base font-bold text-slate-900">Export JSON Backup</h2>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Downloads a complete snapshot of all properties, code counters (preserving deleted code history), and settings. Use this file to restore later or transfer to another browser.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportJSON}
            className="w-full h-11 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export JSON Backup
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h2 className="mt-3 text-base font-bold text-slate-900">Download CSV Inventory Report</h2>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Generates a spreadsheet-ready CSV file compatible with Microsoft Excel and Google Sheets containing all key specs, pricing, locations, and owner contacts.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={properties.length === 0}
            className="w-full h-11 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-900 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-blue-700" />
            Download CSV Report
          </button>
        </div>
      </div>

      {/* Import JSON Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Import JSON Backup</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Validates every record, checks for duplicate property codes, and asks confirmation before replacing existing data.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shrink-0"
          >
            <Upload className="w-4 h-4" />
            Choose JSON File
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Validation Preview */}
        {importPreview && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  {importPreview.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  )}
                  File: {importPreview.fileName}
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Valid records: <strong>{importPreview.records?.length || 0}</strong> of {importPreview.totalInFile || 0}
                  {importPreview.exportedAt ? ` • Exported ${formatDateTime(importPreview.exportedAt)}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Cancel
              </button>
            </div>

            {importPreview.error && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-800">
                {importPreview.error}
              </div>
            )}

            {importPreview.errors?.length > 0 && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 space-y-1 max-h-36 overflow-y-auto">
                <div className="font-bold">Validation warnings / skipped rows:</div>
                {importPreview.errors.map((err, i) => (
                  <div key={i}>• {err}</div>
                ))}
              </div>
            )}

            {importPreview.duplicatesInExisting?.length > 0 && (
              <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-xs text-blue-900">
                <strong>{importPreview.duplicatesInExisting.length} duplicate code(s)</strong> already exist in your current inventory:{' '}
                <span className="font-mono">
                  {importPreview.duplicatesInExisting.slice(0, 8).join(', ')}
                  {importPreview.duplicatesInExisting.length > 8 ? '...' : ''}
                </span>
                . Merge will skip existing codes automatically.
              </div>
            )}

            {importPreview.partialOk && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleMerge}
                  className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                >
                  Merge New Records (Skip Duplicates)
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReplaceOpen(true)}
                  className="px-4 py-2 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold"
                >
                  Replace Entire Inventory
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Start Fresh / Demo Data Management */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">Inventory Reset Tools</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setConfirmDemoOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold"
          >
            <RefreshCw className="w-4 h-4 text-teal-600" />
            Load Sample Demo Inventory
          </button>
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
          >
            <Trash2 className="w-4 h-4" />
            Clear All &amp; Reset Codes to S001 / R001
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Note: Deleting an individual property normally never reuses its code. Only &ldquo;Clear All &amp; Reset Codes&rdquo; resets the sequence back to S001 and R001 for a fresh start.
        </p>
      </div>

      {/* Confirmations */}
      <ConfirmModal
        open={confirmReplaceOpen}
        title="Replace existing inventory?"
        message={`This will replace your current ${properties.length} properties with the ${importPreview?.records?.length || 0} valid properties from "${importPreview?.fileName}". Consider exporting a backup first.`}
        confirmLabel="Yes, Replace Inventory"
        variant="danger"
        onConfirm={handleConfirmReplace}
        onCancel={() => setConfirmReplaceOpen(false)}
      />
      <ConfirmModal
        open={confirmClearOpen}
        title="Clear all properties and reset codes?"
        message="This permanently removes every property in this browser and resets code generation back to S001 and R001. Export a JSON backup first if you need to keep your data."
        confirmLabel="Clear Everything"
        variant="danger"
        onConfirm={async () => {
          await clearAllInventory();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
      <ConfirmModal
        open={confirmDemoOpen}
        title="Load sample demo inventory?"
        message="This replaces your current inventory with 13 realistic sample Sale and Rental properties (S001–S008, R001–R005) to demonstrate search, matching, and exclusions."
        confirmLabel="Load Demo Data"
        variant="primary"
        onConfirm={async () => {
          await restoreDemoInventory();
          setConfirmDemoOpen(false);
        }}
        onCancel={() => setConfirmDemoOpen(false)}
      />
    </div>
  );
}
