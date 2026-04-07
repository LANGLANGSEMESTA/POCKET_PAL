import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Users, Calendar, Package, CreditCard as Edit2, Save, X, Plus, Trash2, Clock, RefreshCw } from 'lucide-react';

interface User {
  id: string;
  email: string;
}

interface SubscriptionPackage {
  id: string;
  name_id: string;
  duration_days: number | null;
}

interface UserSubscription {
  id: string;
  user_id: string;
  package_id: string;
  status: 'active' | 'expired' | 'cancelled';
  starts_at: string;
  expires_at: string | null;
  sets_purchased: number;
  sets_remaining: number | null;
  total_paid: number;
  last_payment_at: string | null;
  subscription_packages: SubscriptionPackage;
  user_email?: string;
}

const UserSubscriptionManager: React.FC = () => {
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSubscription, setEditingSubscription] = useState<UserSubscription | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [searchEmail, setSearchEmail] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [subsRes, usersRes, packagesRes] = await Promise.all([
        supabase
          .from('user_subscriptions')
          .select(`
            *,
            subscription_packages (
              id,
              name_id,
              duration_days
            )
          `)
          .order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, email, full_name').order('email', { ascending: true }),
        supabase
          .from('subscription_packages')
          .select('id, name_id, duration_days')
          .eq('is_active', true)
      ]);

      if (subsRes.error) throw subsRes.error;
      if (usersRes.error) throw usersRes.error;
      if (packagesRes.error) throw packagesRes.error;

      const subsWithEmail = (subsRes.data || []).map(sub => ({
        ...sub,
user_email: usersRes.data.find((u: any) => u.id === sub.user_id)?.email || 'Unknown'      }));

      setSubscriptions(subsWithEmail);
      setUsers(usersRes.data);
      setPackages(packagesRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (subscription: Partial<UserSubscription>) => {
    try {
      if (subscription.id) {
        const { error } = await supabase
          .from('user_subscriptions')
          .update({
            package_id: subscription.package_id,
            status: subscription.status,
            expires_at: subscription.expires_at,
            sets_remaining: subscription.sets_remaining,
          })
          .eq('id', subscription.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_subscriptions')
          .insert([{
            user_id: subscription.user_id,
            package_id: subscription.package_id,
            status: subscription.status || 'active',
            expires_at: subscription.expires_at,
            sets_remaining: subscription.sets_remaining,
          }]);

        if (error) throw error;
      }

      await fetchData();
      setEditingSubscription(null);
      setIsCreating(false);
    } catch (error) {
      console.error('Error saving subscription:', error);
      alert('Failed to save subscription');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this subscription?')) return;

    try {
      const { error } = await supabase
        .from('user_subscriptions')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchData();
    } catch (error) {
      console.error('Error deleting subscription:', error);
      alert('Failed to delete subscription');
    }
  };

  const handleExtend = async (subscription: UserSubscription, days: number) => {
    try {
      const currentExpiry = subscription.expires_at ? new Date(subscription.expires_at) : new Date();
      const newExpiry = new Date(currentExpiry.getTime() + days * 24 * 60 * 60 * 1000);

      const { error } = await supabase
        .from('user_subscriptions')
        .update({
          expires_at: newExpiry.toISOString(),
          status: 'active'
        })
        .eq('id', subscription.id);

      if (error) throw error;
      await fetchData();
    } catch (error) {
      console.error('Error extending subscription:', error);
      alert('Failed to extend subscription');
    }
  };

  const SubscriptionForm: React.FC<{
    subscription: Partial<UserSubscription>;
    onSave: (sub: Partial<UserSubscription>) => void;
    onCancel: () => void;
  }> = ({ subscription, onSave, onCancel }) => {
    const [formData, setFormData] = useState(subscription);

    return (
      <div className="bg-white p-6 rounded-lg shadow-md mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              User Email
            </label>
            <select
              value={formData.user_id}
              onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              disabled={!!subscription.id}
            >
              <option value="">Select User</option>
              {users.map(user => (
                <option key={user.id} value={user.id}>{user.email}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Package
            </label>
            <select
              value={formData.package_id}
              onChange={(e) => setFormData({ ...formData, package_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="">Select Package</option>
              {packages.map(pkg => (
                <option key={pkg.id} value={pkg.id}>{pkg.name_id}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Expires At (empty = lifetime)
            </label>
            <input
              type="datetime-local"
              value={formData.expires_at ? new Date(formData.expires_at).toISOString().slice(0, 16) : ''}
              onChange={(e) => setFormData({ ...formData, expires_at: e.target.value ? new Date(e.target.value).toISOString() : null })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sets Remaining (empty = unlimited)
            </label>
            <input
              type="number"
              value={formData.sets_remaining || ''}
              onChange={(e) => setFormData({ ...formData, sets_remaining: e.target.value ? parseInt(e.target.value) : null })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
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
            Save
          </button>
        </div>
      </div>
    );
  };

  const filteredSubscriptions = subscriptions.filter(sub =>
    !searchEmail || sub.user_email?.toLowerCase().includes(searchEmail.toLowerCase())
  );

  if (loading) {
    return <div className="text-center py-8">Loading subscriptions...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <Users className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-800">User Subscriptions</h2>
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Subscription
        </button>
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <input
          type="text"
          placeholder="Search by email..."
          value={searchEmail}
          onChange={(e) => setSearchEmail(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-md"
        />
      </div>

      {isCreating && (
        <SubscriptionForm
          subscription={{}}
          onSave={handleSave}
          onCancel={() => setIsCreating(false)}
        />
      )}

      {editingSubscription && (
        <SubscriptionForm
          subscription={editingSubscription}
          onSave={handleSave}
          onCancel={() => setEditingSubscription(null)}
        />
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Package
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Expires
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Sets
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Paid
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSubscriptions.map((sub) => (
                <tr key={sub.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{sub.user_email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-900">
                      <Package className="w-4 h-4 mr-2 text-blue-600" />
                      {sub.subscription_packages?.name_id}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      sub.status === 'active' ? 'bg-green-100 text-green-800' :
                      sub.status === 'expired' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {sub.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {sub.expires_at ? (
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                        {new Date(sub.expires_at).toLocaleDateString('id-ID')}
                      </div>
                    ) : (
                      <span className="text-green-600 font-semibold">Lifetime</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {sub.sets_purchased} bought
                    {sub.sets_remaining !== null && ` / ${sub.sets_remaining} left`}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    Rp {sub.total_paid.toLocaleString('id-ID')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <button
                      onClick={() => handleExtend(sub, 30)}
                      className="text-green-600 hover:text-green-900"
                      title="Extend 30 days"
                    >
                      <Clock className="w-4 h-4 inline" />
                    </button>
                    <button
                      onClick={() => setEditingSubscription(sub)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <Edit2 className="w-4 h-4 inline" />
                    </button>
                    <button
                      onClick={() => handleDelete(sub.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredSubscriptions.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No subscriptions found</p>
          </div>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">Quick Actions</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Click <Clock className="w-3 h-3 inline" /> to extend subscription by 30 days</li>
          <li>• Click <Edit2 className="w-3 h-3 inline" /> to edit subscription details</li>
          <li>• Set expires_at to empty for lifetime access</li>
          <li>• Set sets_remaining to empty for unlimited sets</li>
        </ul>
      </div>
    </div>
  );
};

export default UserSubscriptionManager;
