import React, { useEffect, useMemo, useState } from 'react';
import {
  Save,
  ArrowLeft,
  Plus,
  Trash2,
  Upload,
  Link as LinkIcon,
  Info,
  Instagram,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AMENITIES_LIST,
  CONFIGURATIONS,
  FACING_DIRECTIONS,
  FURNISHING_OPTIONS,
  OWNERSHIP_TYPES,
  PARKING_OPTIONS,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
} from '../constants';
import { CodeBadge } from '../components/Badges';
import {
  compressImageFile,
  computePricePerSqFt,
  formatCurrency,
  normalizeImageUrl,
} from '../utils/format';

function createEmptyForm(defaultCity = 'Nashik') {
  return {
    category: 'Sale',
    propertyType: 'Flat / Apartment',
    title: '',
    status: 'Available',
    details: {
      configuration: '2 BHK',
      carpetArea: '',
      builtUpArea: '',
      plotArea: '',
      floor: '',
      totalFloors: '',
      flatsPerFloor: '',
      furnishingStatus: 'Semi-Furnished',
      ageOfProperty: '',
      facing: '',
      parking: 'Covered',
      bathrooms: '2',
      balconies: '1',
      amenities: [],
    },
    location: {
      address: '',
      locality: '',
      area: '',
      city: defaultCity,
      landmark: '',
      googleMapsLink: '',
    },
    financials: {
      askingPrice: '',
      negotiable: 'Yes',
      monthlyRent: '',
      securityDeposit: '',
      maintenanceCharges: '',
    },
    owner: {
      name: '',
      phone: '',
      alternatePhone: '',
      brokerDetails: '',
      ownershipType: 'Freehold',
    },
    inquiryPhone: '',
    media: {
      photos: [],
      videos: [],
      floorPlans: [],
      documents: [],
      instagramReelUrl: '',
    },
    notes: '',
  };
}

export default function PropertyFormPage({ editCode = null }) {
  const {
    settings,
    findByCode,
    getNextCodePreview,
    addProperty,
    updateProperty,
    navigate,
    notify,
  } = useApp();

  const isEdit = Boolean(editCode);
  const existing = isEdit ? findByCode(editCode) : null;

  const [form, setForm] = useState(() => createEmptyForm(settings.defaultCity));
  const [errors, setErrors] = useState({});
  const [customAmenity, setCustomAmenity] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoCaptionInput, setPhotoCaptionInput] = useState('');
  const [videoDraft, setVideoDraft] = useState({ label: '', url: '' });
  const [floorPlanDraft, setFloorPlanDraft] = useState({ label: '', url: '' });
  const [docDraft, setDocDraft] = useState({ label: '', url: '' });
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (isEdit && existing) {
      setForm({
        category: existing.category,
        propertyType: existing.propertyType || 'Flat / Apartment',
        title: existing.title || '',
        status: existing.status || 'Available',
        details: {
          configuration: existing.details?.configuration || '',
          carpetArea: existing.details?.carpetArea || '',
          builtUpArea: existing.details?.builtUpArea || '',
          plotArea: existing.details?.plotArea || '',
          floor: existing.details?.floor || '',
          totalFloors: existing.details?.totalFloors || '',
          flatsPerFloor: existing.details?.flatsPerFloor || '',
          furnishingStatus: existing.details?.furnishingStatus || 'Unfurnished',
          ageOfProperty: existing.details?.ageOfProperty || '',
          facing: existing.details?.facing || '',
          parking: existing.details?.parking || 'None',
          bathrooms: existing.details?.bathrooms ?? '',
          balconies: existing.details?.balconies ?? '',
          amenities: [...(existing.details?.amenities || [])],
        },
        location: {
          address: existing.location?.address || '',
          locality: existing.location?.locality || '',
          area: existing.location?.area || '',
          city: existing.location?.city || '',
          landmark: existing.location?.landmark || '',
          googleMapsLink: existing.location?.googleMapsLink || '',
        },
        financials: {
          askingPrice: existing.financials?.askingPrice || '',
          negotiable: existing.financials?.negotiable || 'Yes',
          monthlyRent: existing.financials?.monthlyRent || '',
          securityDeposit: existing.financials?.securityDeposit || '',
          maintenanceCharges: existing.financials?.maintenanceCharges || '',
        },
        owner: {
          name: existing.owner?.name || '',
          phone: existing.owner?.phone || '',
          alternatePhone: existing.owner?.alternatePhone || '',
          brokerDetails: existing.owner?.brokerDetails || '',
          ownershipType: existing.owner?.ownershipType || 'Freehold',
        },
        inquiryPhone: existing.inquiryPhone || '',
        media: {
          photos: [...(existing.media?.photos || [])],
          videos: [...(existing.media?.videos || [])],
          floorPlans: [...(existing.media?.floorPlans || [])],
          documents: [...(existing.media?.documents || [])],
          instagramReelUrl: existing.media?.instagramReelUrl || '',
        },
        notes: existing.notes || '',
      });
    } else if (!isEdit) {
      setForm(createEmptyForm(settings.defaultCity));
    }
  }, [isEdit, existing, settings.defaultCity]);

  const previewCode = isEdit ? existing?.code : getNextCodePreview(form.category);

  const livePricePerSqFt = useMemo(() => {
    if (form.category !== 'Sale') return 0;
    return computePricePerSqFt(
      form.financials.askingPrice,
      form.details.carpetArea,
      form.details.builtUpArea,
      form.details.plotArea,
      form.propertyType
    );
  }, [
    form.category,
    form.financials.askingPrice,
    form.details.carpetArea,
    form.details.builtUpArea,
    form.details.plotArea,
    form.propertyType,
  ]);

  if (isEdit && !existing) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <h1 className="text-lg font-bold text-slate-900">No property found with this code.</h1>
        <button
          type="button"
          onClick={() => navigate('/properties')}
          className="mt-4 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold"
        >
          Back to All Properties
        </button>
      </div>
    );
  }

  const setNested = (section, key, value) => {
    setForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
    if (errors[`${section}.${key}`]) {
      setErrors((prev) => ({ ...prev, [`${section}.${key}`]: undefined }));
    }
  };

  const toggleAmenity = (item) => {
    setForm((prev) => {
      const current = prev.details.amenities || [];
      const exists = current.includes(item);
      return {
        ...prev,
        details: {
          ...prev.details,
          amenities: exists ? current.filter((a) => a !== item) : [...current, item],
        },
      };
    });
  };

  const addCustomAmenity = () => {
    const val = customAmenity.trim();
    if (!val) return;
    if (!form.details.amenities.includes(val)) {
      setForm((prev) => ({
        ...prev,
        details: { ...prev.details, amenities: [...prev.details.amenities, val] },
      }));
    }
    setCustomAmenity('');
  };

  const addPhotoByUrl = () => {
    const raw = photoUrlInput.trim();
    if (!raw) return;
    const url = normalizeImageUrl(raw);
    const convertedDrive = url !== raw;
    setForm((prev) => ({
      ...prev,
      media: {
        ...prev.media,
        photos: [
          ...prev.media.photos,
          { id: `p_${Date.now()}`, url, caption: photoCaptionInput.trim() },
        ],
      },
    }));
    setPhotoUrlInput('');
    setPhotoCaptionInput('');
    if (convertedDrive) {
      notify('Google Drive link converted to direct image preview.');
    }
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingImage(true);
    try {
      const added = [];
      for (const file of files.slice(0, 4)) {
        const dataUrl = await compressImageFile(file, { maxWidth: 800, quality: 0.68 });
        added.push({
          id: `up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          url: dataUrl,
          caption: file.name.replace(/\.[^.]+$/, ''),
        });
      }
      setForm((prev) => ({
        ...prev,
        media: { ...prev.media, photos: [...prev.media.photos, ...added] },
      }));
      notify(`Added ${added.length} compressed image preview${added.length > 1 ? 's' : ''}.`);
    } catch (err) {
      notify(err.message || 'Could not process image.', 'error');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const removeMediaItem = (bucket, id) => {
    setForm((prev) => ({
      ...prev,
      media: {
        ...prev.media,
        [bucket]: prev.media[bucket].filter((item) => item.id !== id),
      },
    }));
  };

  const addMediaRef = (bucket, draft, setDraft, defaultLabel) => {
    const url = draft.url.trim();
    if (!url) return;
    setForm((prev) => ({
      ...prev,
      media: {
        ...prev.media,
        [bucket]: [
          ...prev.media[bucket],
          { id: `${bucket}_${Date.now()}`, label: draft.label.trim() || defaultLabel, url },
        ],
      },
    }));
    setDraft({ label: '', url: '' });
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Property title is required.';
    if (!form.location.locality.trim()) errs['location.locality'] = 'Locality is required for accurate matching.';
    if (!form.location.city.trim()) errs['location.city'] = 'City is required.';

    if (form.category === 'Sale') {
      const price = Number(form.financials.askingPrice);
      if (!price || price <= 0) errs['financials.askingPrice'] = 'Enter a valid asking price.';
    } else {
      const rent = Number(form.financials.monthlyRent);
      if (!rent || rent <= 0) errs['financials.monthlyRent'] = 'Enter a valid monthly rent.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      notify('Please fix the highlighted required fields.', 'error');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const payload = {
      ...form,
      title: form.title.trim(),
      details: {
        ...form.details,
        carpetArea: Number(form.details.carpetArea) || 0,
        builtUpArea: Number(form.details.builtUpArea) || 0,
        plotArea: Number(form.details.plotArea) || 0,
        bathrooms: form.details.bathrooms === '' ? 0 : Number(form.details.bathrooms),
        balconies: form.details.balconies === '' ? 0 : Number(form.details.balconies),
      },
      financials: {
        askingPrice: form.category === 'Sale' ? Number(form.financials.askingPrice) || 0 : 0,
        negotiable: form.financials.negotiable || 'Yes',
        monthlyRent: form.category === 'Rental' ? Number(form.financials.monthlyRent) || 0 : 0,
        securityDeposit: form.category === 'Rental' ? Number(form.financials.securityDeposit) || 0 : 0,
        maintenanceCharges: form.category === 'Rental' ? Number(form.financials.maintenanceCharges) || 0 : 0,
      },
    };

    if (isEdit) {
      const res = await updateProperty(editCode, payload);
      if (res?.ok) navigate(`/properties/${editCode}`);
    } else {
      const res = await addProperty(payload);
      if (res?.ok) navigate(`/properties/${res.property.code}`);
    }
  };

  const showPlotArea =
    form.propertyType === 'Plot' ||
    form.propertyType === 'Independent House' ||
    form.propertyType === 'Row House' ||
    form.propertyType === 'Villa' ||
    form.propertyType === 'Bungalow' ||
    form.propertyType === 'Warehouse' ||
    form.propertyType === 'Industrial Property';

  const allAmenities = Array.from(new Set([...AMENITIES_LIST, ...(form.details.amenities || [])]));

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => navigate(isEdit ? `/properties/${editCode}` : '/properties')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isEdit ? `Back to ${editCode}` : 'Back to Properties'}
          </button>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {isEdit ? `Edit Property ${editCode}` : 'Add New Property'}
          </h1>
          <p className="text-sm text-slate-500">
            {isEdit
              ? 'Update details below. Property code and category prefix stay locked.'
              : 'Property code is generated automatically and never reused after deletion.'}
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-xs shrink-0">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {isEdit ? 'Property Code' : 'Auto-Generated Code'}
            </div>
            <div className="mt-0.5">
              <CodeBadge code={previewCode} category={form.category} size="lg" />
            </div>
          </div>
        </div>
      </div>

      {/* A. Basic Information */}
      <FormSection title="A. Basic Information">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Property Category" required>
            <div className="grid grid-cols-2 gap-2">
              {['Sale', 'Rental'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  disabled={isEdit}
                  onClick={() => setForm((p) => ({ ...p, category: cat }))}
                  className={`h-10 rounded-lg border text-sm font-semibold transition-colors ${
                    form.category === cat
                      ? cat === 'Sale'
                        ? 'bg-slate-900 text-teal-300 border-slate-900'
                        : 'bg-blue-950 text-blue-100 border-blue-950'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  } ${isEdit ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  {cat} ({cat === 'Sale' ? 'S' : 'R'})
                </button>
              ))}
            </div>
          </Field>

          <Field label="Property Type" required>
            <select
              value={form.propertyType}
              onChange={(e) => setForm((p) => ({ ...p, propertyType: e.target.value }))}
              className={inputCls}
            >
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Property Status">
            <select
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className={inputCls}
            >
              {PROPERTY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Assigned Code">
            <input
              type="text"
              value={previewCode}
              readOnly
              className={`${inputCls} font-mono font-bold bg-slate-100 text-slate-700 cursor-not-allowed`}
            />
          </Field>
        </div>

        <Field label="Property Title" required error={errors.title}>
          <input
            type="text"
            value={form.title}
            onChange={(e) => {
              setForm((p) => ({ ...p, title: e.target.value }));
              if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
            }}
            placeholder="e.g., Spacious 2 BHK Apartment near Gangapur Road"
            className={`${inputCls} ${errors.title ? 'border-rose-400 ring-1 ring-rose-300' : ''}`}
          />
        </Field>
      </FormSection>

      {/* B. Property Details */}
      <FormSection title="B. Property Details">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Configuration">
            <select
              value={form.details.configuration}
              onChange={(e) => setNested('details', 'configuration', e.target.value)}
              className={inputCls}
            >
              <option value="">Select configuration</option>
              {CONFIGURATIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Carpet Area (sq. ft.)">
            <input
              type="number"
              min="0"
              value={form.details.carpetArea}
              onChange={(e) => setNested('details', 'carpetArea', e.target.value)}
              placeholder="e.g., 950"
              className={inputCls}
            />
          </Field>

          <Field label="Built-up Area (sq. ft.)">
            <input
              type="number"
              min="0"
              value={form.details.builtUpArea}
              onChange={(e) => setNested('details', 'builtUpArea', e.target.value)}
              placeholder="e.g., 1200"
              className={inputCls}
            />
          </Field>

          {showPlotArea ? (
            <Field label="Plot Area (sq. ft.)">
              <input
                type="number"
                min="0"
                value={form.details.plotArea}
                onChange={(e) => setNested('details', 'plotArea', e.target.value)}
                placeholder="e.g., 1500"
                className={inputCls}
              />
            </Field>
          ) : (
            <Field label="Furnishing Status">
              <select
                value={form.details.furnishingStatus}
                onChange={(e) => setNested('details', 'furnishingStatus', e.target.value)}
                className={inputCls}
              >
                {FURNISHING_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </Field>
          )}

          {showPlotArea && (
            <Field label="Furnishing Status">
              <select
                value={form.details.furnishingStatus}
                onChange={(e) => setNested('details', 'furnishingStatus', e.target.value)}
                className={inputCls}
              >
                {FURNISHING_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <Field label="Floor">
            <input
              type="text"
              value={form.details.floor}
              onChange={(e) => setNested('details', 'floor', e.target.value)}
              placeholder="e.g., 5 or G+1"
              className={inputCls}
            />
          </Field>

          <Field label="Total Floors">
            <input
              type="text"
              value={form.details.totalFloors}
              onChange={(e) => setNested('details', 'totalFloors', e.target.value)}
              placeholder="e.g., 9"
              className={inputCls}
            />
          </Field>

          <Field label="No. of Flats per Floor">
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={form.details.flatsPerFloor}
              onChange={(e) => setNested('details', 'flatsPerFloor', e.target.value)}
              placeholder="e.g., 4"
              className={inputCls}
            />
          </Field>

          <Field label="Age of Property">
            <input
              type="text"
              value={form.details.ageOfProperty}
              onChange={(e) => setNested('details', 'ageOfProperty', e.target.value)}
              placeholder="e.g., New / 3 Years"
              className={inputCls}
            />
          </Field>

          <Field label="Facing Direction">
            <select
              value={form.details.facing}
              onChange={(e) => setNested('details', 'facing', e.target.value)}
              className={inputCls}
            >
              <option value="">Select facing</option>
              {FACING_DIRECTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Parking Availability">
            <select
              value={form.details.parking}
              onChange={(e) => setNested('details', 'parking', e.target.value)}
              className={inputCls}
            >
              {PARKING_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Bathrooms">
            <input
              type="number"
              min="0"
              value={form.details.bathrooms}
              onChange={(e) => setNested('details', 'bathrooms', e.target.value)}
              className={inputCls}
            />
          </Field>

          <Field label="Balconies">
            <input
              type="number"
              min="0"
              value={form.details.balconies}
              onChange={(e) => setNested('details', 'balconies', e.target.value)}
              className={inputCls}
            />
          </Field>
        </div>

        {/* Amenities */}
        <div className="pt-2">
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Additional Amenities
          </label>
          <div className="flex flex-wrap gap-2">
            {allAmenities.map((item) => {
              const active = form.details.amenities.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleAmenity(item)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-300'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex gap-2 max-w-sm">
            <input
              type="text"
              value={customAmenity}
              onChange={(e) => setCustomAmenity(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomAmenity();
                }
              }}
              placeholder="Add custom amenity..."
              className={inputCls}
            />
            <button
              type="button"
              onClick={addCustomAmenity}
              className="px-3.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold shrink-0"
            >
              Add
            </button>
          </div>
        </div>
      </FormSection>

      {/* C. Location Information */}
      <FormSection title="C. Location Information">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Property Address">
              <input
                type="text"
                value={form.location.address}
                onChange={(e) => setNested('location', 'address', e.target.value)}
                placeholder="Building / Wing / Flat No. / Street"
                className={inputCls}
              />
            </Field>
          </div>

          <Field label="Locality" required error={errors['location.locality']}>
            <input
              type="text"
              value={form.location.locality}
              onChange={(e) => setNested('location', 'locality', e.target.value)}
              placeholder="e.g., Gangapur Road"
              className={`${inputCls} ${errors['location.locality'] ? 'border-rose-400 ring-1 ring-rose-300' : ''}`}
            />
          </Field>

          <Field label="Area / Zone">
            <input
              type="text"
              value={form.location.area}
              onChange={(e) => setNested('location', 'area', e.target.value)}
              placeholder="e.g., West Nashik"
              className={inputCls}
            />
          </Field>

          <Field label="City" required error={errors['location.city']}>
            <input
              type="text"
              value={form.location.city}
              onChange={(e) => setNested('location', 'city', e.target.value)}
              placeholder="e.g., Nashik"
              className={`${inputCls} ${errors['location.city'] ? 'border-rose-400 ring-1 ring-rose-300' : ''}`}
            />
          </Field>

          <Field label="Landmark">
            <input
              type="text"
              value={form.location.landmark}
              onChange={(e) => setNested('location', 'landmark', e.target.value)}
              placeholder="e.g., Near Jehan Circle"
              className={inputCls}
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Google Maps Link">
              <input
                type="text"
                value={form.location.googleMapsLink}
                onChange={(e) => setNested('location', 'googleMapsLink', e.target.value)}
                placeholder="https://maps.google.com/?q=..."
                className={inputCls}
              />
            </Field>
          </div>
        </div>
      </FormSection>

      {/* D. Financial Information (conditional strictly by category) */}
      <FormSection
        title={`D. Financial Information (${form.category})`}
        subtitle={
          form.category === 'Sale'
            ? 'Showing sale-specific pricing fields.'
            : 'Showing rental-specific pricing fields.'
        }
      >
        {form.category === 'Sale' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Asking Price (₹)" required error={errors['financials.askingPrice']}>
              <input
                type="number"
                min="0"
                value={form.financials.askingPrice}
                onChange={(e) => setNested('financials', 'askingPrice', e.target.value)}
                placeholder="e.g., 8500000"
                className={`${inputCls} ${errors['financials.askingPrice'] ? 'border-rose-400 ring-1 ring-rose-300' : ''}`}
              />
              {Number(form.financials.askingPrice) > 0 && (
                <span className="mt-1 block text-xs font-semibold text-teal-700">
                  {formatCurrency(form.financials.askingPrice, { category: 'Sale', compact: true })}
                </span>
              )}
            </Field>

            <Field label="Negotiable">
              <select
                value={form.financials.negotiable}
                onChange={(e) => setNested('financials', 'negotiable', e.target.value)}
                className={inputCls}
              >
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </Field>

            <Field label="Price per Sq. Ft. (Auto-calculated)">
              <input
                type="text"
                readOnly
                value={livePricePerSqFt > 0 ? `₹${livePricePerSqFt.toLocaleString('en-IN')} / sq. ft.` : 'Enter price & area'}
                className={`${inputCls} bg-slate-100 text-slate-700 font-semibold`}
              />
            </Field>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Field label="Monthly Rent (₹)" required error={errors['financials.monthlyRent']}>
              <input
                type="number"
                min="0"
                value={form.financials.monthlyRent}
                onChange={(e) => setNested('financials', 'monthlyRent', e.target.value)}
                placeholder="e.g., 22000"
                className={`${inputCls} ${errors['financials.monthlyRent'] ? 'border-rose-400 ring-1 ring-rose-300' : ''}`}
              />
            </Field>

            <Field label="Security Deposit (₹)">
              <input
                type="number"
                min="0"
                value={form.financials.securityDeposit}
                onChange={(e) => setNested('financials', 'securityDeposit', e.target.value)}
                placeholder="e.g., 60000"
                className={inputCls}
              />
            </Field>

            <Field label="Maintenance Charges (₹/mo)">
              <input
                type="number"
                min="0"
                value={form.financials.maintenanceCharges}
                onChange={(e) => setNested('financials', 'maintenanceCharges', e.target.value)}
                placeholder="e.g., 2000"
                className={inputCls}
              />
            </Field>

            <Field label="Negotiable">
              <select
                value={form.financials.negotiable}
                onChange={(e) => setNested('financials', 'negotiable', e.target.value)}
                className={inputCls}
              >
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </Field>
          </div>
        )}
      </FormSection>

      {/* E. Owner / Contact Information */}
      <FormSection
        title="E. Owner / Contact Information"
        badge={
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
            <ShieldAlert className="w-3 h-3" />
            Internal Only
          </span>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="Owner Name">
            <input
              type="text"
              value={form.owner.name}
              onChange={(e) => setNested('owner', 'name', e.target.value)}
              placeholder="Full name"
              className={inputCls}
            />
          </Field>

          <Field label="Owner Contact Number">
            <input
              type="tel"
              value={form.owner.phone}
              onChange={(e) => setNested('owner', 'phone', e.target.value)}
              placeholder="+91 98230 XXXXX"
              className={inputCls}
            />
          </Field>

          <Field label="Alternate Contact Number">
            <input
              type="tel"
              value={form.owner.alternatePhone}
              onChange={(e) => setNested('owner', 'alternatePhone', e.target.value)}
              placeholder="Optional"
              className={inputCls}
            />
          </Field>

          <Field label="Ownership Type">
            <select
              value={form.owner.ownershipType}
              onChange={(e) => setNested('owner', 'ownershipType', e.target.value)}
              className={inputCls}
            >
              {OWNERSHIP_TYPES.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </Field>

          <div className="sm:col-span-2">
            <Field label="Broker / Agent Details">
              <input
                type="text"
                value={form.owner.brokerDetails}
                onChange={(e) => setNested('owner', 'brokerDetails', e.target.value)}
                placeholder="Direct owner, exclusive mandate, or co-broker details"
                className={inputCls}
              />
            </Field>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100">
          <div className="max-w-sm">
            <Field
              label="Phone Number for Inquiry"
              hint="Shown on the client property card & WhatsApp message (safe to share — separate from owner phone)."
            >
              <input
                type="tel"
                inputMode="tel"
                value={form.inquiryPhone}
                onChange={(e) => setForm((prev) => ({ ...prev, inquiryPhone: e.target.value }))}
                placeholder="+91 98230 XXXXX"
                className={inputCls}
              />
            </Field>
          </div>
        </div>
      </FormSection>

      {/* F. Media */}
      <FormSection title="F. Media & Instagram Reel">
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 flex items-start gap-2.5 text-xs text-blue-900">
          <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Realistic media storage note:</strong> Browser LocalStorage has a ~5 MB total limit. Uploaded photos are automatically compressed into lightweight previews. For large photo sets, high-resolution images, videos, or PDFs, store them on Google Drive / cloud storage and paste their share URLs below.
          </p>
        </div>

        <Field label="Instagram Reel URL">
          <div className="relative">
            <Instagram className="w-4 h-4 text-pink-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={form.media.instagramReelUrl}
              onChange={(e) => setNested('media', 'instagramReelUrl', e.target.value)}
              placeholder="https://www.instagram.com/reel/..."
              className={`${inputCls} pl-10`}
            />
          </div>
        </Field>

        {/* Photographs */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Property Photographs ({form.media.photos.length})
          </label>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={photoUrlInput}
              onChange={(e) => setPhotoUrlInput(e.target.value)}
              placeholder="Paste image or Google Drive link (https://...)"
              className={`${inputCls} md:col-span-5`}
            />
            <input
              type="text"
              value={photoCaptionInput}
              onChange={(e) => setPhotoCaptionInput(e.target.value)}
              placeholder="Caption (optional)"
              className={`${inputCls} md:col-span-3`}
            />
            <button
              type="button"
              onClick={addPhotoByUrl}
              className="md:col-span-2 h-10 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5"
            >
              <LinkIcon className="w-3.5 h-3.5" />
              Add URL
            </button>
            <label className="md:col-span-2 h-10 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploadingImage ? 'Processing...' : 'Upload Preview'}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
                disabled={uploadingImage}
              />
            </label>
          </div>

          {form.media.photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
              {form.media.photos.map((photo) => (
                <div key={photo.id} className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-100 group">
                  <img
                    src={photo.url}
                    alt={photo.caption || 'Property preview'}
                    className="w-full h-28 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeMediaItem('photos', photo.id)}
                    className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-950/75 text-white hover:bg-rose-600 transition-colors"
                    title="Remove photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  {photo.caption && (
                    <div className="px-2 py-1 text-[11px] text-slate-700 bg-white truncate">
                      {photo.caption}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Video, Floor Plan & Document URL References */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
          <MediaRefEditor
            title="Property Videos"
            items={form.media.videos}
            draft={videoDraft}
            setDraft={setVideoDraft}
            onAdd={() => addMediaRef('videos', videoDraft, setVideoDraft, 'Video Tour')}
            onRemove={(id) => removeMediaItem('videos', id)}
            placeholder="Video / Drive URL"
          />
          <MediaRefEditor
            title="Floor Plans"
            items={form.media.floorPlans}
            draft={floorPlanDraft}
            setDraft={setFloorPlanDraft}
            onAdd={() => addMediaRef('floorPlans', floorPlanDraft, setFloorPlanDraft, 'Floor Plan')}
            onRemove={(id) => removeMediaItem('floorPlans', id)}
            placeholder="Floor plan image/PDF URL"
          />
          <MediaRefEditor
            title="Documents"
            items={form.media.documents}
            draft={docDraft}
            setDraft={setDocDraft}
            onAdd={() => addMediaRef('documents', docDraft, setDocDraft, 'Document')}
            onRemove={(id) => removeMediaItem('documents', id)}
            placeholder="Brochure / OC / Doc URL"
          />
        </div>
      </FormSection>

      {/* G. Additional Notes */}
      <FormSection title="G. Additional Information & Notes">
        <Field label="Notes (possession details, highlights, owner conditions, nearby schools/hospitals)">
          <textarea
            rows={5}
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="e.g., Recently renovated, corner property, road-facing, ready to move, near schools and hospitals, special owner conditions..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          />
        </Field>
      </FormSection>

      {/* Sticky Footer Action Bar */}
      <div className="sticky bottom-4 z-10 flex items-center justify-between gap-3 rounded-2xl bg-slate-900/95 backdrop-blur text-white px-5 py-3.5 shadow-xl border border-slate-800">
        <div className="text-xs text-slate-300 hidden sm:block">
          {isEdit ? `Saving updates to ${editCode}` : `Will be saved as code ${previewCode}`}
        </div>
        <div className="flex items-center gap-2.5 ml-auto">
          <button
            type="button"
            onClick={() => navigate(isEdit ? `/properties/${editCode}` : '/properties')}
            className="px-4 py-2 rounded-xl border border-slate-700 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-bold transition-colors"
          >
            <Save className="w-4 h-4" />
            {isEdit ? 'Save Changes' : `Save Property (${previewCode})`}
          </button>
        </div>
      </div>
    </form>
  );
}

const inputCls =
  'w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors';

function FormSection({ title, subtitle, badge, children }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {badge}
      </div>
      {children}
    </section>
  );
}

function Field({ label, required, error, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-slate-700">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

function MediaRefEditor({ title, items, draft, setDraft, onAdd, onRemove, placeholder }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2.5">
      <div className="text-xs font-bold text-slate-700">
        {title} ({items.length})
      </div>
      <div className="space-y-1.5">
        <input
          type="text"
          value={draft.label}
          onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
          placeholder="Label (optional)"
          className="w-full h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <div className="flex gap-1.5">
          <input
            type="text"
            value={draft.url}
            onChange={(e) => setDraft((d) => ({ ...d, url: e.target.value }))}
            placeholder={placeholder}
            className="flex-1 h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="button"
            onClick={onAdd}
            className="h-8 px-2.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 inline-flex items-center"
            title={`Add ${title}`}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {items.length > 0 && (
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs"
            >
              <span className="truncate text-slate-700 font-medium">{item.label}</span>
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                className="text-slate-400 hover:text-rose-600 shrink-0"
                title="Remove"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
