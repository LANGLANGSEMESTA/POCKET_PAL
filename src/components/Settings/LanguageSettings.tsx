import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Languages, Check } from 'lucide-react';

export default function LanguageSettings() {
  const { user } = useAuth();
  const [preferredLanguage, setPreferredLanguage] = useState('all');
  const [showPinyin, setShowPinyin] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);
  const [showMandarin, setShowMandarin] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadSettings();
  }, [user]);

  const loadSettings = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('user_profiles')
      .select('preferred_language, show_pinyin, show_english, show_mandarin')
      .eq('id', user.id)
      .maybeSingle();

    if (data && !error) {
      setPreferredLanguage(data.preferred_language || 'all');
      setShowPinyin(data.show_pinyin ?? true);
      setShowEnglish(data.show_english ?? true);
      setShowMandarin(data.show_mandarin ?? true);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    try {
      setSaving(true);
      setMessage('');

      const { error } = await supabase
        .from('user_profiles')
        .update({
          preferred_language: preferredLanguage,
          show_pinyin: showPinyin,
          show_english: showEnglish,
          show_mandarin: showMandarin
        })
        .eq('id', user.id);

      if (error) throw error;

      setMessage('Settings saved successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Languages className="w-6 h-6 text-blue-600" />
        <h2 className="text-2xl font-bold text-gray-900">Language Preferences</h2>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Primary Display Language
          </label>
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">Show All Languages (Recommended)</option>
            <option value="mandarin">Mandarin Chinese Only</option>
            <option value="pinyin">Pinyin Only</option>
            <option value="english">English Only</option>
          </select>
          <p className="text-sm text-gray-500 mt-1">
            Choose which language to display by default during exams
          </p>
        </div>

        <div className="border-t pt-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Language Display Options</h3>

          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={showMandarin}
                onChange={(e) => setShowMandarin(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded"
              />
              <div>
                <span className="font-medium text-gray-900">Show Mandarin Chinese (中文)</span>
                <p className="text-sm text-gray-500">Display questions in Chinese characters</p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={showPinyin}
                onChange={(e) => setShowPinyin(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded"
              />
              <div>
                <span className="font-medium text-gray-900">Show Pinyin (拼音)</span>
                <p className="text-sm text-gray-500">Display romanized pronunciation</p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={showEnglish}
                onChange={(e) => setShowEnglish(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded"
              />
              <div>
                <span className="font-medium text-gray-900">Show English Translation</span>
                <p className="text-sm text-gray-500">Display questions in English</p>
              </div>
            </label>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">Learning Tips</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Use "All Languages" mode to improve vocabulary across all three formats</li>
            <li>• Pinyin helps with pronunciation and tones</li>
            <li>• English translation aids in comprehension</li>
            <li>• You can toggle languages during exams using the top buttons</li>
          </ul>
        </div>

        {message && (
          <div className={`flex items-center gap-2 p-3 rounded-lg ${
            message.includes('success')
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {message.includes('success') && <Check className="w-5 h-5" />}
            <span>{message}</span>
          </div>
        )}

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? 'Saving...' : 'Save Language Preferences'}
        </button>
      </div>
    </div>
  );
}
