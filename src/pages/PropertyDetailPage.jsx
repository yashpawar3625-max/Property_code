import React from 'react';
import { ArrowLeft, SearchX } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PropertyDetailContent from '../components/PropertyDetailContent';

export default function PropertyDetailPage({ code }) {
  const { findByCode, navigate } = useApp();
  const property = findByCode(code);

  if (!property) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-xs">
        <SearchX className="w-10 h-10 text-slate-300 mx-auto" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">
          No property found with this code.
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Code <span className="font-mono font-semibold text-slate-700">{code}</span> does not exist in your current inventory.
        </p>
        <button
          type="button"
          onClick={() => navigate('/properties')}
          className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All Properties
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => navigate('/properties')}
        className="no-print inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to All Properties
      </button>

      <PropertyDetailContent
        property={property}
        onSelectAlternative={(altCode) => navigate(`/properties/${altCode}`)}
        showRecommendations
      />
    </div>
  );
}
