import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Megaphone, Plus, CreditCard as Edit2, Trash2, Save, X, AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'info' | 'warning' | 'success' | 'urgent';
  target_audience: 'all' | 'students' | 'admins';
  is_active: boolean;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
}

const TYPE_ICONS = {
  info: Info,
  warning: AlertTriangle,
  success: CheckCircle,
  urgent: AlertCircle
};

const TYPE_COLORS = {
  info: 'border-blue-500 bg-blue-500/10',
  warning: 'border-yellow-500 bg-yellow-500/10',
  success: 'border-green-500 bg-green-500/10',
  urgent: 'border-red-500 bg-red-500/10'
};

export default function AnnouncementManager() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Partial<Announcement> | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAnnouncements(data || []);
    } catch (error) {
      console.error('Error fetching announcements:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setIsCreating(true);
    setEditingAnnouncement({
      title: '',
      content: '',
      type: 'info',
      target_audience: 'all',
      is_active: true,
      expires_at: null,
      created_by: user?.id
    });
  };

  const handleEdit = (announcement: Announcement) => {
    setEditingAnnouncement(announcement);
  };

  const handleCancel = () => {
    setEditingAnnouncement(null);
    setIsCreating(false);
  };

  const handleSave = async () => {
    if (!editingAnnouncement) return;

    try {
      if (isCreating) {
        const { error } = await supabase
          .from('announcements')
          .insert([editingAnnouncement]);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('announcements')
          .update(editingAnnouncement)
          .eq('id', editingAnnouncement.id);

        if (error) throw error;
      }

      await fetchAnnouncements();
      handleCancel();
    } catch (error) {
      console.error('Error saving announcement:', error);
      alert('Failed to save announcement');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this announcement?')) return;

    try {
      const { error } = await supabase
        .from('announcements')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchAnnouncements();
    } catch (error) {
      console.error('Error deleting announcement:', error);
      alert('Failed to delete announcement');
    }
  };

  const toggleActive = async (announcement: Announcement) => {
    try {
      const { error } = await supabase
        .from('announcements')
        .update({ is_active: !announcement.is_active })
        .eq('id', announcement.id);

      if (error) throw error;
      await fetchAnnouncements();
    } catch (error) {
      console.error('Error toggling announcement:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading announcements...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Megaphone className="w-8 h-8" />
          Announcement Manager
        </h2>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Create Announcement
        </button>
      </div>

      {editingAnnouncement && (
        <div className="bg-gray-800 rounded-lg p-6 border border-blue-500">
          <h3 className="text-xl font-semibold text-white mb-4">
            {isCreating ? 'Create New Announcement' : 'Edit Announcement'}
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Title</label>
              <input
                type="text"
                value={editingAnnouncement.title || ''}
                onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, title: e.target.value })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                placeholder="Enter announcement title"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Content</label>
              <textarea
                value={editingAnnouncement.content || ''}
                onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, content: e.target.value })}
                rows={4}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                placeholder="Enter announcement content"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Type</label>
                <select
                  value={editingAnnouncement.type || 'info'}
                  onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, type: e.target.value as any })}
                  className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                >
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                  <option value="success">Success</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Target Audience</label>
                <select
                  value={editingAnnouncement.target_audience || 'all'}
                  onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, target_audience: e.target.value as any })}
                  className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                >
                  <option value="all">All Users</option>
                  <option value="students">Students Only</option>
                  <option value="admins">Admins Only</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Expires At (Optional)</label>
                <input
                  type="datetime-local"
                  value={editingAnnouncement.expires_at ? new Date(editingAnnouncement.expires_at).toISOString().slice(0, 16) : ''}
                  onChange={(e) => setEditingAnnouncement({
                    ...editingAnnouncement,
                    expires_at: e.target.value ? new Date(e.target.value).toISOString() : null
                  })}
                  className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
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

      <div className="space-y-4">
        {announcements.map((announcement) => {
          const Icon = TYPE_ICONS[announcement.type];
          const isExpired = announcement.expires_at && new Date(announcement.expires_at) < new Date();

          return (
            <div
              key={announcement.id}
              className={`rounded-lg p-6 border-2 ${TYPE_COLORS[announcement.type]} ${
                !announcement.is_active || isExpired ? 'opacity-50' : ''
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4 flex-1">
                  <Icon className="w-6 h-6 text-white mt-1" />
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-white">{announcement.title}</h3>
                      <span className="px-2 py-1 text-xs rounded bg-gray-700 text-gray-300">
                        {announcement.target_audience}
                      </span>
                      {!announcement.is_active && (
                        <span className="px-2 py-1 text-xs rounded bg-red-600 text-white">
                          Inactive
                        </span>
                      )}
                      {isExpired && (
                        <span className="px-2 py-1 text-xs rounded bg-gray-600 text-gray-300">
                          Expired
                        </span>
                      )}
                    </div>
                    <p className="text-gray-300 mb-2">{announcement.content}</p>
                    <div className="flex gap-4 text-sm text-gray-400">
                      <span>Created: {new Date(announcement.created_at).toLocaleDateString()}</span>
                      {announcement.expires_at && (
                        <span>Expires: {new Date(announcement.expires_at).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => toggleActive(announcement)}
                    className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                      announcement.is_active
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : 'bg-gray-600 hover:bg-gray-700 text-white'
                    }`}
                  >
                    {announcement.is_active ? 'Active' : 'Inactive'}
                  </button>
                  <button
                    onClick={() => handleEdit(announcement)}
                    className="text-blue-400 hover:text-blue-300 p-2"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(announcement.id)}
                    className="text-red-400 hover:text-red-300 p-2"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {announcements.length === 0 && (
        <div className="text-center py-12">
          <Megaphone className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No announcements yet. Create your first announcement!</p>
        </div>
      )}
    </div>
  );
}
