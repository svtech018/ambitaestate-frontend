import axios from 'axios';
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminPropertyService } from '../../services/api';
import type { AdminProperty, PropertyStatus } from '../../types';

const propertyStatuses: PropertyStatus[] = ['ACTIVE', 'PENDING', 'SOLD', 'WITHDRAWN'];

function includesIgnoreCase(value: string | null | undefined, query: string) {
  return (value ?? '').toLowerCase().includes(query.toLowerCase());
}

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data as { message?: string } | undefined;
    return payload?.message ?? fallback;
  }
  return fallback;
}

export default function AdminPropertiesPage() {
  const navigate = useNavigate();
  const [properties, setProperties] = useState<AdminProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterMinPrice, setFilterMinPrice] = useState('');
  const [filterMaxPrice, setFilterMaxPrice] = useState('');
  const [filterMinArea, setFilterMinArea] = useState('');
  const [filterMaxArea, setFilterMaxArea] = useState('');
  const [filterStatus, setFilterStatus] = useState<PropertyStatus | ''>('');

  const filteredProperties = properties.filter((p) => {
    if (searchQuery && !includesIgnoreCase(p.title, searchQuery)) return false;
    if (filterLocation) {
      const loc = filterLocation.toLowerCase();
      const cityMatch = includesIgnoreCase(p.city, loc);
      const stateMatch = includesIgnoreCase(p.state, loc);
      if (!cityMatch && !stateMatch) return false;
    }
    const price = Number(p.price ?? 0);
    const area = Number(p.area ?? 0);
    if (filterMinPrice && price < Number(filterMinPrice)) return false;
    if (filterMaxPrice && price > Number(filterMaxPrice)) return false;
    if (filterMinArea && area < Number(filterMinArea)) return false;
    if (filterMaxArea && area > Number(filterMaxArea)) return false;
    if (filterStatus && p.status !== filterStatus) return false;
    return true;
  });

  const clearFilters = () => {
    setSearchQuery('');
    setFilterLocation('');
    setFilterMinPrice('');
    setFilterMaxPrice('');
    setFilterMinArea('');
    setFilterMaxArea('');
    setFilterStatus('');
  };

  const hasActiveFilters = Boolean(
    searchQuery || filterLocation || filterMinPrice || filterMaxPrice || filterMinArea || filterMaxArea || filterStatus
  );

  const showMessage = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => setMessage(''), 5000);
  }, []);

  const loadProperties = useCallback(async () => {
    const page = await adminPropertyService.getAll(0, 500);
    setProperties(page.content ?? []);
  }, []);

  useEffect(() => {
    setLoading(true);
    void loadProperties()
      .catch((error) => {
        setProperties([]);
        showMessage(getErrorMessage(error, 'Unable to load properties.'), 'error');
      })
      .finally(() => setLoading(false));
  }, [loadProperties, showMessage]);

  const changeStatus = async (property: AdminProperty, status: PropertyStatus) => {
    if (!property.id || property.status === status) return;
    setUpdatingId(property.id);
    try {
      const updated = await adminPropertyService.updateStatus(property.id, status);
      setProperties((current) =>
        current.map((item) => (item.id === property.id ? { ...item, ...updated, status } : item))
      );
      showMessage(`"${property.title}" marked as ${status}.`);
    } catch (error) {
      showMessage(getErrorMessage(error, 'Unable to update property status.'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const removeProperty = async (property: AdminProperty) => {
    if (!property.id) return;
    const confirmed = window.confirm(`Delete "${property.title}"? This cannot be undone.`);
    if (!confirmed) return;

    setUpdatingId(property.id);
    try {
      await adminPropertyService.remove(property.id);
      setProperties((current) => current.filter((item) => item.id !== property.id));
      showMessage('Property deleted successfully.');
    } catch (error) {
      showMessage(getErrorMessage(error, 'Unable to delete property. Please try again.'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  // Derived stats
  const totalProperties = properties.length;
  const activeProperties = properties.filter((p) => p.status === 'ACTIVE').length;
  const soldProperties = properties.filter((p) => p.status === 'SOLD').length;
  const pendingProperties = properties.filter((p) => p.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl bg-white p-5 shadow-sm shadow-stone-200/60">
          <p className="text-xs uppercase tracking-wider text-stone-500">Total listed</p>
          <p className="mt-2 font-serif text-4xl font-bold text-stone-900">{totalProperties}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm shadow-stone-200/60">
          <p className="text-xs uppercase tracking-wider text-emerald-600">Active</p>
          <p className="mt-2 font-serif text-4xl font-bold text-emerald-700">{activeProperties}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm shadow-stone-200/60">
          <p className="text-xs uppercase tracking-wider text-blue-600">Sold</p>
          <p className="mt-2 font-serif text-4xl font-bold text-blue-700">{soldProperties}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm shadow-stone-200/60">
          <p className="text-xs uppercase tracking-wider text-amber-600">Pending</p>
          <p className="mt-2 font-serif text-4xl font-bold text-amber-700">{pendingProperties}</p>
        </div>
      </div>

      <section className="rounded-2xl bg-white p-6 shadow-sm shadow-stone-200/60 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-primary-600">Listings</p>
            <h1 className="mt-2 font-serif text-3xl font-bold text-stone-900">Manage Properties</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {message && (
              <p className={`rounded-full px-4 py-2 text-sm font-medium ${
                messageType === 'success'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-red-50 text-red-700'
              }`}>
                {message}
              </p>
            )}
            <button
              type="button"
              onClick={() => navigate('/admin/properties/new')}
              className="rounded-full bg-primary-500 px-6 py-3 text-sm font-semibold text-stone-950 transition-colors hover:bg-primary-400"
            >
              + Add Property
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="mb-6 rounded-2xl border border-stone-200 bg-stone-50 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <input
              type="text"
              placeholder="Search by name…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-primary-400 focus:outline-none xl:col-span-2"
            />
            <input
              type="text"
              placeholder="Location (city / state)"
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-primary-400 focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min ₹"
                value={filterMinPrice}
                onChange={(e) => setFilterMinPrice(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-primary-400 focus:outline-none"
              />
              <input
                type="number"
                placeholder="Max ₹"
                value={filterMaxPrice}
                onChange={(e) => setFilterMaxPrice(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-primary-400 focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min area"
                value={filterMinArea}
                onChange={(e) => setFilterMinArea(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-primary-400 focus:outline-none"
              />
              <input
                type="number"
                placeholder="Max area"
                value={filterMaxArea}
                onChange={(e) => setFilterMaxArea(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-primary-400 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as PropertyStatus | '')}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-primary-400 focus:outline-none"
              >
                <option value="">All statuses</option>
                {propertyStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              {hasActiveFilters && (
                <button type="button" onClick={clearFilters} className="shrink-0 rounded-xl bg-stone-200 px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-300 transition-colors">
                  Clear
                </button>
              )}
            </div>
          </div>
          {hasActiveFilters && (
            <p className="mt-2 text-xs text-stone-500">
              Showing {filteredProperties.length} of {properties.length} properties
            </p>
          )}
        </div>

        {loading ? (
          <div className="rounded-xl border-2 border-dashed border-stone-200 py-16 text-center">
            <p className="text-lg font-medium text-stone-400">Loading properties…</p>
          </div>
        ) : properties.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-stone-200 py-16 text-center">
            <p className="text-lg font-medium text-stone-400">No properties yet</p>
            <p className="mt-1 text-sm text-stone-400">Click &quot;+ Add Property&quot; to create your first listing.</p>
          </div>
        ) : filteredProperties.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-stone-200 py-16 text-center">
            <p className="text-lg font-medium text-stone-400">No properties match your search</p>
            <button type="button" onClick={clearFilters} className="mt-3 text-sm text-primary-600 hover:underline">Clear filters</button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-stone-200">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-stone-500">Title</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-stone-500">Type</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-stone-500">Location</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-stone-500">Price</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-stone-500">Status</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-stone-500">Featured</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-stone-500 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredProperties.map((property) => {
                  const busy = updatingId === property.id;
                  return (
                    <tr key={property.id} className="transition-colors hover:bg-stone-50">
                      <td className="px-4 py-3.5 font-medium text-stone-900">{property.title}</td>
                      <td className="px-4 py-3.5 text-stone-600">
                        <span className="inline-block rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700">{property.listingType}</span>
                      </td>
                      <td className="px-4 py-3.5 text-stone-600">{property.city || '—'}, {property.state || '—'}</td>
                      <td className="px-4 py-3.5 font-medium text-stone-900">&#8377;{Number(property.price ?? 0).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3.5">
                        <select
                          value={property.status}
                          disabled={busy}
                          onChange={(e) => void changeStatus(property, e.target.value as PropertyStatus)}
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:opacity-60 ${
                            property.status === 'ACTIVE' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' :
                            property.status === 'PENDING' ? 'border-amber-200 bg-amber-50 text-amber-700' :
                            property.status === 'SOLD' ? 'border-blue-200 bg-blue-50 text-blue-700' :
                            'border-stone-200 bg-stone-100 text-stone-600'
                          }`}
                        >
                          {propertyStatuses.map((status) => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5 text-stone-600">
                        {property.featured ? (
                          <span className="inline-flex items-center gap-1 text-primary-600"><svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg> Yes</span>
                        ) : <span className="text-stone-400">No</span>}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => navigate(`/admin/properties/${property.id}/edit`)}
                            className="rounded-lg bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-100 disabled:opacity-60"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void removeProperty(property)}
                            className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
                          >
                            {busy ? 'Working…' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
