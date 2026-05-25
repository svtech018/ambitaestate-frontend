import axios from 'axios';
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminPropertyService } from '../../services/api';
import type { AdminProperty, PropertyStatus } from '../../types';

const propertyStatuses: PropertyStatus[] = ['ACTIVE', 'PENDING', 'SOLD', 'WITHDRAWN'];

export default function AdminPropertiesPage() {
  const navigate = useNavigate();
  const [properties, setProperties] = useState<AdminProperty[]>([]);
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
    if (searchQuery && !p.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterLocation) {
      const loc = filterLocation.toLowerCase();
      if (!p.city.toLowerCase().includes(loc) && !p.state.toLowerCase().includes(loc)) return false;
    }
    if (filterMinPrice && p.price < Number(filterMinPrice)) return false;
    if (filterMaxPrice && p.price > Number(filterMaxPrice)) return false;
    if (filterMinArea && p.area < Number(filterMinArea)) return false;
    if (filterMaxArea && p.area > Number(filterMaxArea)) return false;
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

  const hasActiveFilters = searchQuery || filterLocation || filterMinPrice || filterMaxPrice || filterMinArea || filterMaxArea || filterStatus;

  const showMessage = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => setMessage(''), 5000);
  }, []);

  const loadProperties = async () => {
    const page = await adminPropertyService.getAll(0, 500);
    setProperties(page.content);
  };

  useEffect(() => {
    void loadProperties().catch(() => setProperties([]));
  }, []);

  const markAsSold = async (property: AdminProperty) => {
    if (!property.id) return;
    await adminPropertyService.update(property.id, { ...property, status: 'SOLD' });
    showMessage(`"${property.title}" marked as sold.`);
    await loadProperties();
  };

  const removeProperty = async (id?: number) => {
    if (!id) return;
    try {
      await adminPropertyService.remove(id);
      showMessage('Property deleted successfully.');
      await loadProperties();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const msg = (error.response?.data as { message?: string } | undefined)?.message;
        showMessage(msg ?? 'Unable to delete property. Please try again.', 'error');
      } else {
        showMessage('Unable to delete property. Please try again.', 'error');
      }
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

        {properties.length === 0 ? (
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
                {filteredProperties.map((property) => (
                  <tr key={property.id} className="transition-colors hover:bg-stone-50">
                    <td className="px-4 py-3.5 font-medium text-stone-900">{property.title}</td>
                    <td className="px-4 py-3.5 text-stone-600">
                      <span className="inline-block rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700">{property.listingType}</span>
                    </td>
                    <td className="px-4 py-3.5 text-stone-600">{property.city}, {property.state}</td>
                    <td className="px-4 py-3.5 font-medium text-stone-900">&#8377;{property.price?.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        property.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' :
                        property.status === 'PENDING' ? 'bg-amber-50 text-amber-700' :
                        property.status === 'SOLD' ? 'bg-blue-50 text-blue-700' :
                        'bg-stone-100 text-stone-600'
                      }`}>{property.status}</span>
                    </td>
                    <td className="px-4 py-3.5 text-stone-600">
                      {property.featured ? (
                        <span className="inline-flex items-center gap-1 text-primary-600"><svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg> Yes</span>
                      ) : <span className="text-stone-400">No</span>}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button type="button" onClick={() => navigate(`/admin/properties/${property.id}/edit`)} className="rounded-lg bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-100">Edit</button>
                        {property.status !== 'SOLD' && (
                          <button type="button" onClick={() => void markAsSold(property)} className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100">Mark Sold</button>
                        )}
                        <button type="button" onClick={() => void removeProperty(property.id)} className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}