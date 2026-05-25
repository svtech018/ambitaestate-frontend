import axios from 'axios';
import { useEffect, useState, type FormEvent, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { adminPropertyService } from '../../services/api';
import type { AdminProperty, AreaUnit, ListingType, PropertyStatus, PropertyType } from '../../types';
import CustomSelect from '../../components/CustomSelect';

type PropertyFormErrors = Partial<Record<'title' | 'price' | 'address' | 'city' | 'state' | 'area' | 'description' | 'imageUrls' | 'zipCode' | 'bedrooms' | 'bathrooms' | 'parkingSpaces' | 'yearBuilt', string>>;

interface UploadedImageItem {
  name: string;
  size: number;
  mimeType: string;
  bytes: number[];
  previewUrl: string;
}

const emptyProperty: AdminProperty = {
  title: '',
  description: '',
  propertyType: 'HOUSES_BUNGALOWS',
  listingType: 'SALE',
  price: 0,
  address: '',
  city: '',
  state: '',
  zipCode: '',
  area: 0,
  areaUnit: 'SQFT',
  bedrooms: 0,
  bathrooms: 0,
  parkingSpaces: 0,
  yearBuilt: new Date().getFullYear(),
  imageUrls: [],
  youtubeVideoUrl: '',
  amenities: [],
  status: 'ACTIVE',
  featured: false,
};

const propertyTypes: PropertyType[] = [
  'LAND_PLOTS',
  'HOUSES_BUNGALOWS',
  'APARTMENTS_FLATS',
  'COMMERCIAL_SHOPS',
  'COFFEE_ESTATES',
  'AGRICULTURE_LANDS',
  'RESORT_SPA',
];

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  LAND_PLOTS: 'Land/Plots',
  HOUSES_BUNGALOWS: 'Houses/Bungalows',
  APARTMENTS_FLATS: 'Apartments/Flats',
  COMMERCIAL_SHOPS: 'Commercial Shops/Spaces',
  COFFEE_ESTATES: 'Coffee Estates',
  AGRICULTURE_LANDS: 'Agriculture Lands',
  RESORT_SPA: 'Resort/Spa',
};

const listingTypes: ListingType[] = ['SALE', 'RENT'];
const propertyStatuses: PropertyStatus[] = ['ACTIVE', 'PENDING', 'SOLD', 'WITHDRAWN'];

function showBedrooms(type: PropertyType) {
  return type === 'HOUSES_BUNGALOWS' || type === 'APARTMENTS_FLATS';
}
function showBathrooms(type: PropertyType) {
  return type === 'HOUSES_BUNGALOWS' || type === 'APARTMENTS_FLATS' || type === 'COMMERCIAL_SHOPS';
}
function showParking(type: PropertyType) {
  return type !== 'LAND_PLOTS' && type !== 'AGRICULTURE_LANDS';
}
function showYearBuilt(type: PropertyType) {
  return type !== 'LAND_PLOTS' && type !== 'AGRICULTURE_LANDS';
}

async function fileToUploadedImage(file: File): Promise<UploadedImageItem> {
  const previewUrl = await new Promise<string>((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      const MAX_DIM = 1920;
      let width = img.naturalWidth;
      let height = img.naturalHeight;

      if (width === 0 || height === 0) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error(`Could not read dimensions for: ${file.name}`));
        return;
      }

      if (width > MAX_DIM || height > MAX_DIM) {
        if (width >= height) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
        reader.readAsDataURL(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      URL.revokeObjectURL(objectUrl);
      resolve(dataUrl);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Failed to load image: ${file.name}`));
    };

    img.src = objectUrl;
  });

  return {
    name: file.name,
    size: file.size,
    mimeType: 'image/jpeg',
    bytes: [],
    previewUrl,
  };
}

function getNumberInputValue(value: number | undefined): string {
  if (value === undefined || value === null || value === 0) return '';
  return String(value);
}

function parseNumberInput(value: string): number {
  if (value.trim() === '') return 0;
  return Number(value);
}

function focusField(fieldId: string) {
  const element = document.getElementById(fieldId);
  if (element instanceof HTMLElement) {
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    element.focus();
  }
}

export default function AdminPropertyFormPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState<AdminProperty>(emptyProperty);
  const [uploadedImages, setUploadedImages] = useState<UploadedImageItem[]>([]);
  const [fieldErrors, setFieldErrors] = useState<PropertyFormErrors>({});
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');
  const [loading, setLoading] = useState(isEdit);

  const showMessage = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => setMessage(''), 5000);
  }, []);

  useEffect(() => {
    if (!isEdit || !id) return;
    adminPropertyService.getById(Number(id))
      .then((property) => {
        setForm({
          ...property,
          imageUrls: property.imageUrls ?? [],
          amenities: property.amenities ?? [],
          youtubeVideoUrl: property.youtubeVideoUrl ?? '',
          zipCode: property.zipCode ?? '',
          area: property.area ?? 0,
          areaUnit: property.areaUnit ?? 'SQFT',
          bedrooms: property.bedrooms ?? 0,
          bathrooms: property.bathrooms ?? 0,
          parkingSpaces: property.parkingSpaces ?? 0,
          yearBuilt: property.yearBuilt ?? new Date().getFullYear(),
          description: property.description ?? '',
        });
        setUploadedImages(
          (property.imageUrls ?? []).map((imageUrl, index) => ({
            name: `image-${index + 1}`,
            size: 0,
            mimeType: 'image/*',
            bytes: [],
            previewUrl: imageUrl,
          }))
        );
        setLoading(false);
      })
      .catch(() => {
        showMessage('Failed to load property.', 'error');
        setLoading(false);
      });
  }, [id, isEdit, showMessage]);

  const updateField = <K extends keyof AdminProperty>(field: K, value: AdminProperty[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validateForm = (): PropertyFormErrors => {
    const errors: PropertyFormErrors = {};
    if (!form.title.trim()) errors.title = 'Title is required.';
    if (form.price <= 0) errors.price = 'Price must be greater than 0.';
    if (!form.address.trim()) errors.address = 'Address is required.';
    if (!form.city.trim()) errors.city = 'City is required.';
    if (!form.state.trim()) errors.state = 'State is required.';
    if (form.area <= 0) errors.area = 'Area must be greater than 0.';
    if (!form.description.trim()) errors.description = 'Description is required.';
    if (uploadedImages.length === 0) errors.imageUrls = 'At least one property image is required.';
    return errors;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateForm();
    setFieldErrors(errors);
    const firstErrorField = Object.keys(errors)[0];
    if (firstErrorField) {
      focusField(firstErrorField === 'imageUrls' ? 'property-image-upload' : `property-${firstErrorField}`);
      return;
    }

    const payload: AdminProperty = {
      ...form,
      imageUrls: uploadedImages.map((item) => item.previewUrl).filter(Boolean),
      amenities: form.amenities.filter(Boolean),
    };

    try {
      if (isEdit && id) {
        await adminPropertyService.update(Number(id), payload);
        showMessage('Property updated successfully.');
      } else {
        await adminPropertyService.create(payload);
        showMessage('Property created successfully.');
      }
      setTimeout(() => navigate('/admin/properties'), 800);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const responseData = error.response?.data as { success?: boolean; message?: string; data?: unknown } | undefined;
        const fieldData = responseData?.data;
        if (fieldData && typeof fieldData === 'object' && !Array.isArray(fieldData)) {
          const fieldMap: Record<string, keyof PropertyFormErrors> = {
            title: 'title', price: 'price', address: 'address', city: 'city', state: 'state',
            area: 'area', description: 'description', zipCode: 'zipCode', bedrooms: 'bedrooms',
            bathrooms: 'bathrooms', parkingSpaces: 'parkingSpaces', yearBuilt: 'yearBuilt',
          };
          const apiErrors: PropertyFormErrors = {};
          let hasFieldErrors = false;
          Object.entries(fieldData as Record<string, unknown>).forEach(([rawKey, msg]) => {
            const key = rawKey.includes('.') ? rawKey.split('.').pop()! : rawKey;
            const mapped = fieldMap[key];
            if (mapped && typeof msg === 'string') { apiErrors[mapped] = msg; hasFieldErrors = true; }
          });
          if (hasFieldErrors) {
            setFieldErrors(apiErrors);
            showMessage(responseData?.message ?? 'Please fix the highlighted fields and try again.');
            return;
          }
        }
        showMessage(responseData?.message ?? 'Unable to save property right now.', 'error');
      } else {
        showMessage('Unable to save property right now.', 'error');
      }
    }
  };

  const removeUploadedImage = (indexToRemove: number) => {
    setUploadedImages((current) => current.filter((_, index) => index !== indexToRemove));
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    const convertedFiles = await Promise.all(files.map(fileToUploadedImage));
    setUploadedImages((current) => [...current, ...convertedFiles]);
    setFieldErrors((existing) => ({ ...existing, imageUrls: undefined }));
    event.target.value = '';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/admin/properties')}
            className="mb-2 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800 transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to properties
          </button>
          <p className="text-xs uppercase tracking-[0.3em] text-primary-600">Property form</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-stone-900">
            {isEdit ? 'Edit Property' : 'Add New Property'}
          </h1>
        </div>
        {message && (
          <p className={`rounded-full px-4 py-2 text-sm font-medium ${
            messageType === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
          }`}>
            {message}
          </p>
        )}
      </div>

      {/* Form */}
      <section className="rounded-2xl bg-white p-6 shadow-sm shadow-stone-200/60 sm:p-8">
        <form onSubmit={(e) => { void handleSubmit(e); }} className="grid gap-5 md:grid-cols-2">
          <label className="block text-sm font-medium text-stone-700">
            <span className="mb-2 block">Title <span className="text-red-500">*</span></span>
            <input id="property-title" value={form.title} onChange={(e) => updateField('title', e.target.value)} className={`w-full rounded-2xl border px-4 py-3 ${fieldErrors.title ? 'border-red-400' : 'border-stone-300'}`} required />
            {fieldErrors.title && <p className="mt-2 text-sm text-red-600">{fieldErrors.title}</p>}
          </label>
          <label className="block text-sm font-medium text-stone-700">
            <span className="mb-2 block">Price <span className="text-red-500">*</span></span>
            <input id="property-price" value={getNumberInputValue(form.price)} onChange={(e) => updateField('price', parseNumberInput(e.target.value))} className={`w-full rounded-2xl border px-4 py-3 ${fieldErrors.price ? 'border-red-400' : 'border-stone-300'}`} type="number" min="0" step="0.01" required />
            {fieldErrors.price && <p className="mt-2 text-sm text-red-600">{fieldErrors.price}</p>}
          </label>
          <label className="block text-sm font-medium text-stone-700">
            <span className="mb-2 block">Property type</span>
            <CustomSelect
              value={form.propertyType}
              options={propertyTypes.map((type) => ({ label: PROPERTY_TYPE_LABELS[type], value: type }))}
              onChange={(value) => setForm({ ...form, propertyType: value as PropertyType })}
            />
          </label>
          <label className="block text-sm font-medium text-stone-700">
            <span className="mb-2 block">Listing type</span>
            <CustomSelect
              value={form.listingType}
              options={listingTypes.map((type) => ({ label: type, value: type }))}
              onChange={(value) => setForm({ ...form, listingType: value as ListingType })}
            />
          </label>
          <label className="block text-sm font-medium text-stone-700 md:col-span-2">
            <span className="mb-2 block">Address <span className="text-red-500">*</span></span>
            <input id="property-address" value={form.address} onChange={(e) => updateField('address', e.target.value)} className={`w-full rounded-2xl border px-4 py-3 ${fieldErrors.address ? 'border-red-400' : 'border-stone-300'}`} required />
            {fieldErrors.address && <p className="mt-2 text-sm text-red-600">{fieldErrors.address}</p>}
          </label>
          <label className="block text-sm font-medium text-stone-700">
            <span className="mb-2 block">City <span className="text-red-500">*</span></span>
            <input id="property-city" value={form.city} onChange={(e) => updateField('city', e.target.value)} className={`w-full rounded-2xl border px-4 py-3 ${fieldErrors.city ? 'border-red-400' : 'border-stone-300'}`} required />
            {fieldErrors.city && <p className="mt-2 text-sm text-red-600">{fieldErrors.city}</p>}
          </label>
          <label className="block text-sm font-medium text-stone-700">
            <span className="mb-2 block">State <span className="text-red-500">*</span></span>
            <input id="property-state" value={form.state} onChange={(e) => updateField('state', e.target.value)} className={`w-full rounded-2xl border px-4 py-3 ${fieldErrors.state ? 'border-red-400' : 'border-stone-300'}`} required />
            {fieldErrors.state && <p className="mt-2 text-sm text-red-600">{fieldErrors.state}</p>}
          </label>
          <label className="block text-sm font-medium text-stone-700">
            <span className="mb-2 block">ZIP code</span>
            <input id="property-zipCode" value={form.zipCode} onChange={(e) => { setForm((f) => ({ ...f, zipCode: e.target.value })); setFieldErrors((fe) => ({ ...fe, zipCode: undefined })); }} className={`w-full rounded-2xl border px-4 py-3 ${fieldErrors.zipCode ? 'border-red-400' : 'border-stone-300'}`} />
            {fieldErrors.zipCode && <p className="mt-2 text-sm text-red-600">{fieldErrors.zipCode}</p>}
          </label>
          <label className="block text-sm font-medium text-stone-700">
            <span className="mb-2 block">Status</span>
            <CustomSelect
              value={form.status}
              options={propertyStatuses.map((status) => ({ label: status, value: status }))}
              onChange={(value) => setForm({ ...form, status: value as PropertyStatus })}
            />
          </label>
          <label className="block text-sm font-medium text-stone-700 md:col-span-2">
            <span className="mb-2 block">Area <span className="text-red-500">*</span></span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <div className="md:col-span-2">
                <input id="property-area" value={getNumberInputValue(form.area)} onChange={(e) => updateField('area', parseNumberInput(e.target.value))} className={`w-full rounded-2xl border px-4 py-3 ${fieldErrors.area ? 'border-red-400' : 'border-stone-300'}`} type="number" min="0" step="0.01" />
              </div>
              <div>
                <CustomSelect
                  value={form.areaUnit}
                  options={[{ label: 'Sq.ft', value: 'SQFT' }, { label: 'Cents', value: 'CENTS' }]}
                  onChange={(value) => updateField('areaUnit', value as AreaUnit)}
                />
              </div>
            </div>
            {fieldErrors.area && <p className="mt-2 text-sm text-red-600">{fieldErrors.area}</p>}
          </label>
          {showBedrooms(form.propertyType) && (
            <label className="block text-sm font-medium text-stone-700">
              <span className="mb-2 block">Bedrooms</span>
              <input value={getNumberInputValue(form.bedrooms)} onChange={(e) => setForm({ ...form, bedrooms: parseNumberInput(e.target.value) })} className="w-full rounded-2xl border border-stone-300 px-4 py-3" type="number" min="0" />
            </label>
          )}
          {showBathrooms(form.propertyType) && (
            <label className="block text-sm font-medium text-stone-700">
              <span className="mb-2 block">Bathrooms</span>
              <input value={getNumberInputValue(form.bathrooms)} onChange={(e) => setForm({ ...form, bathrooms: parseNumberInput(e.target.value) })} className="w-full rounded-2xl border border-stone-300 px-4 py-3" type="number" min="0" />
            </label>
          )}
          {showParking(form.propertyType) && (
            <label className="block text-sm font-medium text-stone-700">
              <span className="mb-2 block">Parking spaces</span>
              <input value={getNumberInputValue(form.parkingSpaces)} onChange={(e) => setForm({ ...form, parkingSpaces: parseNumberInput(e.target.value) })} className="w-full rounded-2xl border border-stone-300 px-4 py-3" type="number" min="0" />
            </label>
          )}
          {showYearBuilt(form.propertyType) && (
            <label className="block text-sm font-medium text-stone-700">
              <span className="mb-2 block">Year built</span>
              <input value={getNumberInputValue(form.yearBuilt)} onChange={(e) => setForm({ ...form, yearBuilt: parseNumberInput(e.target.value) })} className="w-full rounded-2xl border border-stone-300 px-4 py-3" type="number" min="1800" />
            </label>
          )}
          <label className="block text-sm font-medium text-stone-700 md:col-span-2">
            <span className="mb-2 block">YouTube URL</span>
            <input value={form.youtubeVideoUrl} onChange={(e) => setForm({ ...form, youtubeVideoUrl: e.target.value })} className="w-full rounded-2xl border border-stone-300 px-4 py-3" />
          </label>
          <label className="block text-sm font-medium text-stone-700 md:col-span-2">
            <span className="mb-2 block">Description <span className="text-red-500">*</span></span>
            <textarea id="property-description" value={form.description} onChange={(e) => updateField('description', e.target.value)} className={`min-h-32 w-full rounded-2xl border px-4 py-3 ${fieldErrors.description ? 'border-red-400' : 'border-stone-300'}`} />
            {fieldErrors.description && <p className="mt-2 text-sm text-red-600">{fieldErrors.description}</p>}
          </label>
          <div className="block text-sm font-medium text-stone-700">
            <span className="mb-2 block">Property images <span className="text-red-500">*</span></span>
            <label id="property-image-upload" tabIndex={-1} className={`flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed bg-stone-50 px-4 py-6 text-center transition-colors hover:border-primary-500 hover:bg-primary-50/40 ${fieldErrors.imageUrls ? 'border-red-400' : 'border-stone-300'}`}>
              <span className="text-sm font-medium text-stone-800">Upload image files</span>
              <span className="mt-2 text-xs text-stone-500">Each file is converted to a byte array in the browser, then reconstructed into a previewable image.</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { void handleFileUpload(e); }} />
            </label>
            {fieldErrors.imageUrls && <p className="mt-2 text-sm text-red-600">{fieldErrors.imageUrls}</p>}
            {uploadedImages.length > 0 && (
              <div className="mt-4 space-y-3">
                {uploadedImages.map((image, index) => (
                  <div key={`${image.name}-${index}`} className="rounded-2xl border border-stone-200 p-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-stone-900">{image.name}</p>
                        <p className="mt-1 text-xs text-stone-500">
                          {image.mimeType} · {image.size > 0 ? `${Math.round(image.size / 1024)} KB` : 'Existing image'}
                        </p>
                      </div>
                      <button type="button" onClick={() => removeUploadedImage(index)} className="text-xs font-semibold text-red-700">Remove</button>
                    </div>
                    <img src={image.previewUrl} alt={image.name} className="mt-3 h-28 w-full rounded-2xl object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>
          <label className="block text-sm font-medium text-stone-700 md:col-span-2">
            <span className="mb-2 block">Amenities</span>
            <div className="rounded-2xl border border-stone-300 px-4 py-3 space-y-3">
              <input
                placeholder="Type an amenity and press Enter (e.g., Pool, Parking, etc.)"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                    e.preventDefault();
                    const newAmenity = e.currentTarget.value.trim();
                    if (!form.amenities.includes(newAmenity)) {
                      setForm((f) => ({ ...f, amenities: [...f.amenities, newAmenity] }));
                    }
                    e.currentTarget.value = '';
                  }
                }}
                className="w-full border-0 bg-transparent px-0 py-0 text-sm focus:outline-none focus:ring-0"
              />
              {form.amenities.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-200">
                  {form.amenities.map((amenity, idx) => (
                    <div key={idx} className="inline-flex items-center gap-2 rounded-full bg-primary-100 px-3 py-1.5 text-sm text-primary-700">
                      <span>{amenity}</span>
                      <button type="button" onClick={() => setForm((f) => ({ ...f, amenities: f.amenities.filter((_, i) => i !== idx) }))} className="ml-1 hover:text-primary-900 font-semibold">×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </label>
          <label className="flex items-center gap-3 rounded-2xl border border-stone-300 px-4 py-4 text-sm font-medium text-stone-700 md:col-span-2">
            <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
            Feature this property on the public site
          </label>
          <div className="flex flex-wrap gap-3 md:col-span-2">
            <button type="submit" className="rounded-full bg-primary-500 px-6 py-3 text-sm font-semibold text-stone-950 hover:bg-primary-400 transition-colors">
              {isEdit ? 'Update property' : 'Create property'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/properties')}
              className="rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
