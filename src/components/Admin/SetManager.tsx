import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';
import { Plus, CreditCard as Edit, Trash2, Save, X, Package } from 'lucide-react';

interface QuestionSet {
  id: string;
  set_number: number;
  title: string;
  description: string;
  category: string;
  subject: string;
  is_free: boolean;
  is_coming_soon: boolean;
  is_active: boolean;
  price_usd: number;
  price_idr: number;
  question_count: number;
  time_limit_minutes: number;
  difficulty_level: string;
  composition_algebra_pct?: number;
  composition_geometry_pct?: number;
  composition_arithmetic_pct?: number;
  composition_statistics_pct?: number;
}

export function SetManager() {
  const [sets, setSets] = useState<QuestionSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSet, setEditingSet] = useState<QuestionSet | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const emptySet: Partial<QuestionSet> = {
    set_number: 0,
    title: '',
    description: '',
    category: '',
    subject: 'Mathematics',
    is_free: false,
    is_coming_soon: false,
    is_active: true,
    price_usd: 0,
    price_idr: 0,
    question_count: 20,
    time_limit_minutes: 60,
    difficulty_level: 'Medium',
    composition_algebra_pct: 35,
    composition_geometry_pct: 30,
    composition_arithmetic_pct: 20,
    composition_statistics_pct: 15,
  };

  useEffect(() => {
    loadSets();
  }, []);

  const loadSets = async () => {
    const { data } = await supabase
      .from('question_sets')
      .select('*')
      .order('set_number');

    setSets(data || []);
    setLoading(false);
  };

  const handleSave = async (set: Partial<QuestionSet>) => {
    if (set.id) {
      const { error } = await supabase
        .from('question_sets')
        .update(set)
        .eq('id', set.id);

      if (error) {
        alert('Error updating set: ' + error.message);
        return;
      }
    } else {
      const { error } = await supabase
        .from('question_sets')
        .insert([set]);

      if (error) {
        alert('Error creating set: ' + error.message);
        return;
      }
    }

    setEditingSet(null);
    setIsCreating(false);
    loadSets();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this set?')) return;

    const { error } = await supabase
      .from('question_sets')
      .delete()
      .eq('id', id);

    if (error) {
      alert('Error deleting set: ' + error.message);
      return;
    }

    loadSets();
  };

  if (loading) {
    return <div className="text-white text-center">Loading sets...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Question Sets</h2>
        <button
          onClick={() => {
            setEditingSet(emptySet as QuestionSet);
            setIsCreating(true);
          }}
          className="flex items-center gap-2 bg-[#d4af37] text-white px-4 py-2 rounded-lg hover:bg-[#c19b2f] transition-colors"
        >
          <Plus className="w-5 h-5" />
          New Set
        </button>
      </div>

      {(editingSet || isCreating) && (
        <SetForm
          set={editingSet || (emptySet as QuestionSet)}
          onSave={handleSave}
          onCancel={() => {
            setEditingSet(null);
            setIsCreating(false);
          }}
        />
      )}

      <div className="grid grid-cols-1 gap-4">
        {sets.map((set) => (
          <motion.div
            key={set.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg p-6 shadow-xl"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <Package className="w-6 h-6 text-[#1a365d]" />
                  <h3 className="text-xl font-bold text-gray-900">
                    Set {set.set_number}: {set.title}
                  </h3>
                  {set.is_free && (
                    <span className="bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded">
                      FREE
                    </span>
                  )}
                  {set.is_coming_soon && (
                    <span className="bg-gray-100 text-gray-800 text-xs font-semibold px-2 py-1 rounded">
                      Coming Soon
                    </span>
                  )}
                </div>
                <p className="text-gray-600 mb-3">{set.description}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-gray-500">Subject:</span>
                    <span className="ml-2 font-semibold">{set.subject}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Category:</span>
                    <span className="ml-2 font-semibold">{set.category}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Questions:</span>
                    <span className="ml-2 font-semibold">{set.question_count}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Time:</span>
                    <span className="ml-2 font-semibold">{set.time_limit_minutes} mins</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Difficulty:</span>
                    <span className="ml-2 font-semibold">{set.difficulty_level}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Price USD:</span>
                    <span className="ml-2 font-semibold">${set.price_usd}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Price IDR:</span>
                    <span className="ml-2 font-semibold">Rp {set.price_idr.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Active:</span>
                    <span className="ml-2 font-semibold">{set.is_active ? 'Yes' : 'No'}</span>
                  </div>
                </div>
                {set.subject === 'Mathematics' && (
                  <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="text-xs font-semibold text-blue-900 mb-1">Composition:</div>
                    <div className="grid grid-cols-4 gap-2 text-xs text-blue-800">
                      <div>Algebra: {set.composition_algebra_pct}%</div>
                      <div>Geometry: {set.composition_geometry_pct}%</div>
                      <div>Arithmetic: {set.composition_arithmetic_pct}%</div>
                      <div>Statistics: {set.composition_statistics_pct}%</div>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-2 ml-4">
                <button
                  onClick={() => setEditingSet(set)}
                  className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                >
                  <Edit className="w-5 h-5" />
                </button>
                <button
                  onClick={() => handleDelete(set.id)}
                  className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function SetForm({
  set,
  onSave,
  onCancel,
}: {
  set: QuestionSet;
  onSave: (set: Partial<QuestionSet>) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<Partial<QuestionSet>>(set);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-lg p-6 shadow-xl"
    >
      <h3 className="text-xl font-bold text-gray-900 mb-4">
        {set.id ? 'Edit Set' : 'Create New Set'}
      </h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Set Number</label>
            <input
              type="number"
              value={formData.set_number}
              onChange={(e) => setFormData({ ...formData, set_number: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
            <select
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
            >
              <option value="Mathematics">Mathematics</option>
              <option value="Physics">Physics</option>
              <option value="Chemistry">Chemistry</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              rows={3}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <input
              type="text"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
            <select
              value={formData.difficulty_level}
              onChange={(e) => setFormData({ ...formData, difficulty_level: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question Count</label>
            <input
              type="number"
              value={formData.question_count}
              onChange={(e) => setFormData({ ...formData, question_count: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Time Limit (minutes)</label>
            <input
              type="number"
              value={formData.time_limit_minutes}
              onChange={(e) => setFormData({ ...formData, time_limit_minutes: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Price USD</label>
            <input
              type="number"
              value={formData.price_usd}
              onChange={(e) => setFormData({ ...formData, price_usd: parseFloat(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              step="0.01"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Price IDR</label>
            <input
              type="number"
              value={formData.price_idr}
              onChange={(e) => setFormData({ ...formData, price_idr: parseFloat(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
            />
          </div>
        </div>

        {formData.subject === 'Mathematics' && (
          <div className="border-t pt-4">
            <h4 className="font-semibold text-gray-900 mb-3">Question Composition</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Algebra %</label>
                <input
                  type="number"
                  value={formData.composition_algebra_pct}
                  onChange={(e) => setFormData({ ...formData, composition_algebra_pct: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
                  step="0.01"
                  min="0"
                  max="100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Geometry %</label>
                <input
                  type="number"
                  value={formData.composition_geometry_pct}
                  onChange={(e) => setFormData({ ...formData, composition_geometry_pct: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
                  step="0.01"
                  min="0"
                  max="100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Arithmetic %</label>
                <input
                  type="number"
                  value={formData.composition_arithmetic_pct}
                  onChange={(e) => setFormData({ ...formData, composition_arithmetic_pct: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
                  step="0.01"
                  min="0"
                  max="100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Statistics %</label>
                <input
                  type="number"
                  value={formData.composition_statistics_pct}
                  onChange={(e) => setFormData({ ...formData, composition_statistics_pct: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
                  step="0.01"
                  min="0"
                  max="100"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.is_free}
              onChange={(e) => setFormData({ ...formData, is_free: e.target.checked })}
              className="w-4 h-4 text-[#1a365d] border-gray-300 rounded focus:ring-[#1a365d]"
            />
            <span className="text-sm font-medium text-gray-700">Free Set</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="w-4 h-4 text-[#1a365d] border-gray-300 rounded focus:ring-[#1a365d]"
            />
            <span className="text-sm font-medium text-gray-700">Active</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.is_coming_soon}
              onChange={(e) => setFormData({ ...formData, is_coming_soon: e.target.checked })}
              className="w-4 h-4 text-[#1a365d] border-gray-300 rounded focus:ring-[#1a365d]"
            />
            <span className="text-sm font-medium text-gray-700">Coming Soon</span>
          </label>
        </div>

        <div className="flex gap-3 justify-end pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
          >
            <X className="w-4 h-4" />
            Cancel
          </button>
          <button
            type="submit"
            className="flex items-center gap-2 px-4 py-2 bg-[#1a365d] text-white rounded-lg hover:bg-[#2d4a7c] transition-colors"
          >
            <Save className="w-4 h-4" />
            Save Set
          </button>
        </div>
      </form>
    </motion.div>
  );
}

export default SetManager;
