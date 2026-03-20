import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Award, Plus, CreditCard as Edit2, Trash2, Save, X, Trophy, Star, Zap, Target, Flame, Calendar } from 'lucide-react';

interface Badge {
  id: string;
  name: string;
  description: string;
  icon_url: string;
  criteria_type: string;
  criteria_value: number;
  points: number;
  tier: string;
  is_active: boolean;
  created_at: string;
}

const ICON_OPTIONS = [
  { name: 'trophy', Icon: Trophy },
  { name: 'star', Icon: Star },
  { name: 'zap', Icon: Zap },
  { name: 'target', Icon: Target },
  { name: 'flame', Icon: Flame },
  { name: 'calendar', Icon: Calendar },
  { name: 'award', Icon: Award }
];

const TIER_COLORS = {
  bronze: 'bg-amber-700 text-amber-100',
  silver: 'bg-gray-400 text-gray-900',
  gold: 'bg-yellow-500 text-yellow-900',
  platinum: 'bg-cyan-400 text-cyan-900'
};

export default function BadgeManager() {
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingBadge, setEditingBadge] = useState<Partial<Badge> | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchBadges();
  }, []);

  const fetchBadges = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('badges')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBadges(data || []);
    } catch (error) {
      console.error('Error fetching badges:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setIsCreating(true);
    setEditingBadge({
      name: '',
      description: '',
      icon_url: 'trophy',
      criteria_type: 'completion',
      criteria_value: 1,
      points: 10,
      tier: 'bronze',
      is_active: true
    });
  };

  const handleEdit = (badge: Badge) => {
    setEditingBadge(badge);
  };

  const handleCancel = () => {
    setEditingBadge(null);
    setIsCreating(false);
  };

  const handleSave = async () => {
    if (!editingBadge) return;

    try {
      if (isCreating) {
        const { error } = await supabase
          .from('badges')
          .insert([editingBadge]);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('badges')
          .update(editingBadge)
          .eq('id', editingBadge.id);

        if (error) throw error;
      }

      await fetchBadges();
      handleCancel();
    } catch (error) {
      console.error('Error saving badge:', error);
      alert('Failed to save badge');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this badge?')) return;

    try {
      const { error } = await supabase
        .from('badges')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchBadges();
    } catch (error) {
      console.error('Error deleting badge:', error);
      alert('Failed to delete badge');
    }
  };

  const toggleActive = async (badge: Badge) => {
    try {
      const { error } = await supabase
        .from('badges')
        .update({ is_active: !badge.is_active })
        .eq('id', badge.id);

      if (error) throw error;
      await fetchBadges();
    } catch (error) {
      console.error('Error toggling badge:', error);
    }
  };

  const getIcon = (iconName: string) => {
    const icon = ICON_OPTIONS.find(i => i.name === iconName);
    return icon ? icon.Icon : Trophy;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading badges...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Award className="w-8 h-8" />
          Badge Management
        </h2>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Create Badge
        </button>
      </div>

      {editingBadge && (
        <div className="bg-gray-800 rounded-lg p-6 border border-blue-500">
          <h3 className="text-xl font-semibold text-white mb-4">
            {isCreating ? 'Create New Badge' : 'Edit Badge'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Name</label>
              <input
                type="text"
                value={editingBadge.name || ''}
                onChange={(e) => setEditingBadge({ ...editingBadge, name: e.target.value })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Icon</label>
              <select
                value={editingBadge.icon_url || 'trophy'}
                onChange={(e) => setEditingBadge({ ...editingBadge, icon_url: e.target.value })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
              >
                {ICON_OPTIONS.map(({ name, Icon }) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
              <textarea
                value={editingBadge.description || ''}
                onChange={(e) => setEditingBadge({ ...editingBadge, description: e.target.value })}
                rows={3}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Criteria Type</label>
              <select
                value={editingBadge.criteria_type || 'completion'}
                onChange={(e) => setEditingBadge({ ...editingBadge, criteria_type: e.target.value })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
              >
                <option value="completion">Completion</option>
                <option value="score">Score</option>
                <option value="streak">Streak</option>
                <option value="speed">Speed</option>
                <option value="accuracy">Accuracy</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Criteria Value</label>
              <input
                type="number"
                value={editingBadge.criteria_value || 0}
                onChange={(e) => setEditingBadge({ ...editingBadge, criteria_value: parseInt(e.target.value) })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Points</label>
              <input
                type="number"
                value={editingBadge.points || 0}
                onChange={(e) => setEditingBadge({ ...editingBadge, points: parseInt(e.target.value) })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Tier</label>
              <select
                value={editingBadge.tier || 'bronze'}
                onChange={(e) => setEditingBadge({ ...editingBadge, tier: e.target.value })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
              >
                <option value="bronze">Bronze</option>
                <option value="silver">Silver</option>
                <option value="gold">Gold</option>
                <option value="platinum">Platinum</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              onClick={handleSave}
              className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
            <button
              onClick={handleCancel}
              className="flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {badges.map((badge) => {
          const Icon = getIcon(badge.icon_url);
          return (
            <div
              key={badge.id}
              className={`bg-gray-800 rounded-lg p-6 border ${
                badge.is_active ? 'border-gray-700' : 'border-red-500/50 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-lg ${TIER_COLORS[badge.tier as keyof typeof TIER_COLORS]}`}>
                  <Icon className="w-8 h-8" />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(badge)}
                    className="text-blue-400 hover:text-blue-300"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(badge.id)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-semibold text-white mb-2">{badge.name}</h3>
              <p className="text-gray-400 text-sm mb-4">{badge.description}</p>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Criteria:</span>
                  <span className="text-white">{badge.criteria_type} - {badge.criteria_value}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Points:</span>
                  <span className="text-yellow-400 font-semibold">{badge.points}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Tier:</span>
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${TIER_COLORS[badge.tier as keyof typeof TIER_COLORS]}`}>
                    {badge.tier}
                  </span>
                </div>
              </div>

              <button
                onClick={() => toggleActive(badge)}
                className={`w-full mt-4 px-4 py-2 rounded-lg transition-colors ${
                  badge.is_active
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-gray-600 hover:bg-gray-700 text-white'
                }`}
              >
                {badge.is_active ? 'Active' : 'Inactive'}
              </button>
            </div>
          );
        })}
      </div>

      {badges.length === 0 && (
        <div className="text-center py-12">
          <Award className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No badges yet. Create your first badge!</p>
        </div>
      )}
    </div>
  );
}
