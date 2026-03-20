import { useState, useEffect } from 'react';
import { Save, Settings, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface SiteSetting {
  id: string;
  key: string;
  value: string;
  description: string | null;
  category: string;
  updated_at: string;
}

interface SettingsByCategory {
  [category: string]: SiteSetting[];
}

export default function SiteSettingsManager() {
  const [settings, setSettings] = useState<SiteSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [editedValues, setEditedValues] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .order('category', { ascending: true })
        .order('key', { ascending: true });

      if (error) throw error;

      setSettings(data || []);
      const initialValues: { [key: string]: string } = {};
      data?.forEach(setting => {
        initialValues[setting.key] = setting.value;
      });
      setEditedValues(initialValues);
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleValueChange = (key: string, value: string) => {
    setEditedValues(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage(null);

      const updates = settings
        .filter(setting => editedValues[setting.key] !== setting.value)
        .map(setting => ({
          id: setting.id,
          value: editedValues[setting.key]
        }));

      if (updates.length === 0) {
        setMessage({ type: 'success', text: 'No changes to save' });
        return;
      }

      for (const update of updates) {
        const { error } = await supabase
          .from('site_settings')
          .update({ value: update.value })
          .eq('id', update.id);

        if (error) throw error;
      }

      setMessage({ type: 'success', text: `Successfully updated ${updates.length} setting(s)` });
      await loadSettings();

      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const groupByCategory = (): SettingsByCategory => {
    return settings.reduce((acc, setting) => {
      if (!acc[setting.category]) {
        acc[setting.category] = [];
      }
      acc[setting.category].push(setting);
      return acc;
    }, {} as SettingsByCategory);
  };

  const getCategoryTitle = (category: string): string => {
    const titles: { [key: string]: string } = {
      general: 'General Settings',
      contact: 'Contact Information',
      social: 'Social Media Links',
      legal: 'Legal Pages'
    };
    return titles[category] || category.charAt(0).toUpperCase() + category.slice(1);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const settingsByCategory = groupByCategory();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Settings className="w-8 h-8 text-blue-600" />
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Site Settings</h2>
            <p className="text-sm text-gray-600">Manage your website information and contact details</p>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Save className="w-5 h-5" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {message && (
        <div className={`flex items-center gap-3 p-4 rounded-lg ${
          message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div className="space-y-6">
        {Object.entries(settingsByCategory).map(([category, categorySettings]) => (
          <div key={category} className="bg-white rounded-xl border-2 border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 border-b-2 border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">{getCategoryTitle(category)}</h3>
            </div>
            <div className="p-6 space-y-4">
              {categorySettings.map(setting => (
                <div key={setting.key} className="space-y-2">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <label htmlFor={setting.key} className="block text-sm font-semibold text-gray-700 mb-1">
                        {setting.key.split('_').map(word =>
                          word.charAt(0).toUpperCase() + word.slice(1)
                        ).join(' ')}
                      </label>
                      {setting.description && (
                        <p className="text-xs text-gray-500 mb-2">{setting.description}</p>
                      )}
                    </div>
                  </div>
                  {setting.key.includes('url') || setting.key === 'site_tagline' ? (
                    <input
                      id={setting.key}
                      type="text"
                      value={editedValues[setting.key] || ''}
                      onChange={(e) => handleValueChange(setting.key, e.target.value)}
                      className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring focus:ring-blue-200 transition-all"
                      placeholder={setting.description || ''}
                    />
                  ) : (
                    <input
                      id={setting.key}
                      type="text"
                      value={editedValues[setting.key] || ''}
                      onChange={(e) => handleValueChange(setting.key, e.target.value)}
                      className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring focus:ring-blue-200 transition-all"
                      placeholder={setting.description || ''}
                    />
                  )}
                  {editedValues[setting.key] !== setting.value && (
                    <p className="text-xs text-amber-600">• Modified (unsaved)</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">Important Notes:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Changes will be reflected across the entire website immediately after saving</li>
              <li>The Footer component will automatically display the updated information</li>
              <li>Social media links should be complete URLs (e.g., https://facebook.com/yourpage)</li>
              <li>Use '#' for social links you don't want to display yet</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
