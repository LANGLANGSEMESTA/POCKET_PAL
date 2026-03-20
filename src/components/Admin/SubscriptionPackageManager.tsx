import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Package, Plus, CreditCard as Edit2, Trash2, Save, X, TrendingUp } from 'lucide-react';

interface SubscriptionPackage {
  id: string;
  name: string;
  name_id: string;
  description: string;
  description_id: string;
  price: number;
  price_idr: number | null;
  price_usd: number | null;
  original_price: number | null;
  package_type: 'per_set' | 'bulk' | 'lifetime' | 'subscription' | 'free' | 'single_subject' | 'all_in_one';
  set_count: number | null;
  duration_days: number | null;
  features: string[];
  is_popular: boolean;
  is_active: boolean;
  display_order: number;
}

const SubscriptionPackageManager: React.FC = () => {
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPackage, setEditingPackage] = useState<SubscriptionPackage | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const emptyPackage: Partial<SubscriptionPackage> = {
    name: '',
    name_id: '',
    description: '',
    description_id: '',
    price: 0,
    price_idr: 0,
    price_usd: 0,
    original_price: null,
    package_type: 'per_set',
    set_count: 1,
    duration_days: 30,
    features: [],
    is_popular: false,
    is_active: true,
    display_order: 0,
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_packages')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) throw error;
      setPackages(data || []);
    } catch (error) {
      console.error('Error fetching packages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (pkg: Partial<SubscriptionPackage>) => {
    try {
      if (pkg.id) {
        const { error } = await supabase
          .from('subscription_packages')
          .update({
            name: pkg.name,
            name_id: pkg.name_id,
            description: pkg.description,
            description_id: pkg.description_id,
            price: pkg.price,
            price_idr: pkg.price_idr,
            price_usd: pkg.price_usd,
            original_price: pkg.original_price,
            package_type: pkg.package_type,
            set_count: pkg.set_count,
            duration_days: pkg.duration_days,
            features: pkg.features,
            is_popular: pkg.is_popular,
            is_active: pkg.is_active,
            display_order: pkg.display_order,
          })
          .eq('id', pkg.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('subscription_packages')
          .insert([pkg]);

        if (error) throw error;
      }

      await fetchPackages();
      setEditingPackage(null);
      setIsCreating(false);
    } catch (error) {
      console.error('Error saving package:', error);
      alert('Failed to save package');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this package?')) return;

    try {
      const { error } = await supabase
        .from('subscription_packages')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchPackages();
    } catch (error) {
      console.error('Error deleting package:', error);
      alert('Failed to delete package');
    }
  };

  const PackageForm: React.FC<{ pkg: Partial<SubscriptionPackage>; onSave: (pkg: Partial<SubscriptionPackage>) => void; onCancel: () => void }> = ({ pkg, onSave, onCancel }) => {
    const [formData, setFormData] = useState(pkg);

    return (
      <div className="bg-white p-6 rounded-lg shadow-md mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Package Name (EN)
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="e.g., 5 Question Sets"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Package Name (ID)
            </label>
            <input
              type="text"
              value={formData.name_id}
              onChange={(e) => setFormData({ ...formData, name_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="e.g., 5 Set Soal"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (EN)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              rows={2}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (ID)
            </label>
            <textarea
              value={formData.description_id}
              onChange={(e) => setFormData({ ...formData, description_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              rows={2}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Price (IDR)
            </label>
            <input
              type="number"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Price IDR
              </label>
              <input
                type="number"
                value={formData.price_idr || ''}
                onChange={(e) => setFormData({ ...formData, price_idr: e.target.value ? parseFloat(e.target.value) : null })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="e.g., 25000"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Price USD
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.price_usd || ''}
                onChange={(e) => setFormData({ ...formData, price_usd: e.target.value ? parseFloat(e.target.value) : null })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="e.g., 1.67"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Original Price (Optional)
            </label>
            <input
              type="number"
              value={formData.original_price || ''}
              onChange={(e) => setFormData({ ...formData, original_price: e.target.value ? parseFloat(e.target.value) : null })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="For showing discounts"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Package Type
            </label>
            <select
              value={formData.package_type}
              onChange={(e) => setFormData({ ...formData, package_type: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="free">Free Trial</option>
              <option value="per_set">Per Set</option>
              <option value="bulk">Bulk (Multiple Sets)</option>
              <option value="single_subject">Single Subject</option>
              <option value="all_in_one">All-In-One</option>
              <option value="lifetime">Lifetime</option>
              <option value="subscription">Subscription</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Set Count (null = unlimited)
            </label>
            <input
              type="number"
              value={formData.set_count || ''}
              onChange={(e) => setFormData({ ...formData, set_count: e.target.value ? parseInt(e.target.value) : null })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="e.g., 5 or leave empty for unlimited"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Duration (Days, null = lifetime)
            </label>
            <input
              type="number"
              value={formData.duration_days || ''}
              onChange={(e) => setFormData({ ...formData, duration_days: e.target.value ? parseInt(e.target.value) : null })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="e.g., 30, 60, 90 or leave empty for lifetime"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Display Order
            </label>
            <input
              type="number"
              value={formData.display_order}
              onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>

          <div className="flex items-center space-x-4">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.is_popular}
                onChange={(e) => setFormData({ ...formData, is_popular: e.target.checked })}
                className="mr-2"
              />
              <span className="text-sm font-medium text-gray-700">Popular</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="mr-2"
              />
              <span className="text-sm font-medium text-gray-700">Active</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end space-x-2 mt-4">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
          >
            <X className="inline-block w-4 h-4 mr-1" />
            Cancel
          </button>
          <button
            onClick={() => onSave(formData)}
            className="px-4 py-2 text-white bg-blue-600 rounded-md hover:bg-blue-700"
          >
            <Save className="inline-block w-4 h-4 mr-1" />
            Save Package
          </button>
        </div>
      </div>
    );
  };

  if (loading) {
    return <div className="text-center py-8">Loading packages...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <Package className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-800">Subscription Packages</h2>
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Package
        </button>
      </div>

      {isCreating && (
        <PackageForm
          pkg={emptyPackage}
          onSave={handleSave}
          onCancel={() => setIsCreating(false)}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {packages.map((pkg) => (
          editingPackage?.id === pkg.id ? (
            <div key={pkg.id} className="col-span-full">
              <PackageForm
                pkg={editingPackage}
                onSave={handleSave}
                onCancel={() => setEditingPackage(null)}
              />
            </div>
          ) : (
            <div
              key={pkg.id}
              className={`relative bg-white p-6 rounded-lg shadow-md border-2 ${
                pkg.is_popular ? 'border-yellow-400' : 'border-gray-200'
              } ${!pkg.is_active ? 'opacity-60' : ''}`}
            >
              {pkg.is_popular && (
                <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 px-3 py-1 rounded-bl-lg rounded-tr-lg text-xs font-bold flex items-center">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  POPULAR
                </div>
              )}

              <div className="mb-4">
                <h3 className="text-xl font-bold text-gray-800">{pkg.name_id}</h3>
                <p className="text-sm text-gray-600 mt-1">{pkg.description_id}</p>
              </div>

              <div className="mb-4">
                <div className="flex items-baseline">
                  <span className="text-3xl font-bold text-gray-900">
                    Rp {pkg.price.toLocaleString('id-ID')}
                  </span>
                  {pkg.original_price && (
                    <span className="ml-2 text-sm text-gray-500 line-through">
                      Rp {pkg.original_price.toLocaleString('id-ID')}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2 text-sm text-gray-600 mb-4">
                <div>Type: <span className="font-semibold">{pkg.package_type}</span></div>
                <div>Sets: <span className="font-semibold">{pkg.set_count || 'Unlimited'}</span></div>
                <div>Duration: <span className="font-semibold">{pkg.duration_days ? `${pkg.duration_days} days` : 'Lifetime'}</span></div>
                <div>Order: <span className="font-semibold">{pkg.display_order}</span></div>
                <div>Status: <span className={`font-semibold ${pkg.is_active ? 'text-green-600' : 'text-red-600'}`}>
                  {pkg.is_active ? 'Active' : 'Inactive'}
                </span></div>
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    setIsCreating(false);
                    setEditingPackage(pkg);
                  }}
                  className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center justify-center"
                >
                  <Edit2 className="w-4 h-4 mr-1" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(pkg.id)}
                  className="px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )
        ))}
      </div>

      {packages.length === 0 && !isCreating && (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No packages found. Create your first package!</p>
        </div>
      )}
    </div>
  );
};

export default SubscriptionPackageManager;
