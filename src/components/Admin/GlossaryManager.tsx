import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { BookOpen, Plus, CreditCard as Edit2, Trash2, Search, Filter, Star, Upload, File } from 'lucide-react';
import { parseGlossaryDocx, parseSimpleGlossaryDocx } from '../../lib/glossaryParser';

interface GlossaryTerm {
  id: string;
  subject: string;
  category: string;
  term_chinese: string;
  term_pinyin: string;
  term_english: string;
  definition_chinese: string;
  definition_pinyin: string;
  definition_english: string;
  example_chinese?: string;
  example_pinyin?: string;
  example_english?: string;
  difficulty_level: string;
  usage_count: number;
  is_active: boolean;
}

export default function GlossaryManager() {
  const [terms, setTerms] = useState<GlossaryTerm[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTerm, setEditingTerm] = useState<GlossaryTerm | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [formData, setFormData] = useState<Partial<GlossaryTerm>>({
    subject: 'mathematics',
    category: '',
    term_chinese: '',
    term_pinyin: '',
    term_english: '',
    definition_chinese: '',
    definition_pinyin: '',
    definition_english: '',
    example_chinese: '',
    example_pinyin: '',
    example_english: '',
    difficulty_level: 'intermediate',
    is_active: true
  });
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState('');

  useEffect(() => {
    loadTerms();
  }, [subjectFilter]);

  const loadTerms = async () => {
    setLoading(true);
    let query = supabase
      .from('glossary_terms')
      .select('*')
      .order('term_english');

    if (subjectFilter !== 'all') {
      query = query.eq('subject', subjectFilter);
    }

    const { data, error } = await query;

    if (!error && data) {
      setTerms(data);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!formData.term_chinese || !formData.term_english || !formData.definition_english) {
      alert('Please fill in required fields');
      return;
    }

    try {
      if (editingTerm) {
        const { error } = await supabase
          .from('glossary_terms')
          .update(formData)
          .eq('id', editingTerm.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('glossary_terms')
          .insert([formData]);

        if (error) throw error;
      }

      setShowForm(false);
      setEditingTerm(null);
      resetForm();
      loadTerms();
    } catch (error) {
      console.error('Error saving term:', error);
      alert('Failed to save term');
    }
  };

  const handleEdit = (term: GlossaryTerm) => {
    setEditingTerm(term);
    setFormData(term);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this term?')) return;

    const { error } = await supabase
      .from('glossary_terms')
      .delete()
      .eq('id', id);

    if (!error) {
      loadTerms();
    }
  };

  const resetForm = () => {
    setFormData({
      subject: 'mathematics',
      category: '',
      term_chinese: '',
      term_pinyin: '',
      term_english: '',
      definition_chinese: '',
      definition_pinyin: '',
      definition_english: '',
      example_chinese: '',
      example_pinyin: '',
      example_english: '',
      difficulty_level: 'intermediate',
      is_active: true
    });
  };

  const handleDocxUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportStatus('Reading DOCX file...');

    try {
      const arrayBuffer = await file.arrayBuffer();
      const mammoth = await import('mammoth');
      const result = await mammoth.extractRawText({ arrayBuffer });
      const text = result.value;

      const isSimpleFormat = text.split('\n').some(line =>
        line.match(/[\u4e00-\u9fa5]+\s*[：:|\t]\s*[A-Za-z]/)
      );

      let parsedTerms;
      if (isSimpleFormat) {
        setImportStatus('Parsing simple format...');
        parsedTerms = parseSimpleGlossaryDocx(text, subjectFilter !== 'all' ? subjectFilter : 'mathematics');
      } else {
        setImportStatus('Parsing detailed format...');
        parsedTerms = await parseGlossaryDocx(file);
      }

      if (parsedTerms.length === 0) {
        throw new Error('No terms found in the document');
      }

      setImportStatus(`Processing ${parsedTerms.length} terms...`);

      const termsToInsert = parsedTerms.map(term => ({
        subject: subjectFilter !== 'all' ? subjectFilter : 'mathematics',
        category: term.category || '',
        term_chinese: term.term_chinese,
        term_pinyin: term.term_pinyin || '',
        term_english: term.term_english || '',
        definition_chinese: term.definition_chinese || '',
        definition_pinyin: term.definition_pinyin || '',
        definition_english: term.definition_english || term.term_english || '',
        example_chinese: term.example_chinese || '',
        example_pinyin: term.example_pinyin || '',
        example_english: term.example_english || '',
        difficulty_level: term.difficulty_level || 'intermediate',
        usage_count: 0,
        is_active: true
      }));

      const { error } = await supabase
        .from('glossary_terms')
        .insert(termsToInsert);

      if (error) throw error;

      setImportStatus(`Successfully imported ${termsToInsert.length} terms!`);
      setTimeout(() => {
        setImportStatus('');
        setImporting(false);
        loadTerms();
      }, 2000);

    } catch (error: any) {
      setImportStatus(`Error: ${error.message}`);
      setTimeout(() => {
        setImportStatus('');
        setImporting(false);
      }, 5000);
    }

    e.target.value = '';
  };

  const filteredTerms = terms.filter(term =>
    searchQuery === '' ||
    term.term_chinese.toLowerCase().includes(searchQuery.toLowerCase()) ||
    term.term_pinyin.toLowerCase().includes(searchQuery.toLowerCase()) ||
    term.term_english.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const subjectColors: Record<string, string> = {
    mathematics: 'bg-blue-100 text-blue-800',
    physics: 'bg-purple-100 text-purple-800',
    chemistry: 'bg-green-100 text-green-800'
  };

  return (
    <div className="bg-gray-900 rounded-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <BookOpen className="w-8 h-8 text-blue-400" />
          <h2 className="text-2xl font-bold text-white">Glossary Manager</h2>
        </div>
        <div className="flex gap-3">
          <label className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors cursor-pointer">
            <File className="w-5 h-5" />
            Import DOCX
            <input
              type="file"
              accept=".docx"
              onChange={handleDocxUpload}
              className="hidden"
              disabled={importing}
            />
          </label>
          <button
            onClick={() => {
              setShowForm(true);
              setEditingTerm(null);
              resetForm();
            }}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-5 h-5" />
            Add Term
          </button>
        </div>
      </div>

      {importStatus && (
        <div className={`mb-6 p-4 rounded-lg ${
          importStatus.includes('Error')
            ? 'bg-red-100 text-red-800 border border-red-300'
            : importStatus.includes('Successfully')
            ? 'bg-green-100 text-green-800 border border-green-300'
            : 'bg-blue-100 text-blue-800 border border-blue-300'
        }`}>
          {importStatus}
        </div>
      )}

      <div className="mb-6 flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search terms in any language..."
            className="w-full pl-10 pr-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="all">All Subjects</option>
          <option value="mathematics">Mathematics</option>
          <option value="physics">Physics</option>
          <option value="chemistry">Chemistry</option>
        </select>
      </div>

      {showForm && (
        <div className="mb-6 bg-gray-800 rounded-lg p-6 border border-blue-500">
          <h3 className="text-xl font-semibold text-white mb-4">
            {editingTerm ? 'Edit Term' : 'Add New Term'}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">Subject *</label>
              <select
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
              >
                <option value="mathematics">Mathematics</option>
                <option value="physics">Physics</option>
                <option value="chemistry">Chemistry</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-1">Category *</label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="e.g., Algebra, Mechanics, Organic"
                className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-1">Difficulty Level</label>
              <select
                value={formData.difficulty_level}
                onChange={(e) => setFormData({ ...formData, difficulty_level: e.target.value })}
                className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
              >
                <option value="basic">Basic</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="flex items-center">
              <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4"
                />
                Active
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-gray-300 mb-1">中文 Term *</label>
                <input
                  type="text"
                  value={formData.term_chinese}
                  onChange={(e) => setFormData({ ...formData, term_chinese: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">Pinyin Term *</label>
                <input
                  type="text"
                  value={formData.term_pinyin}
                  onChange={(e) => setFormData({ ...formData, term_pinyin: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">English Term *</label>
                <input
                  type="text"
                  value={formData.term_english}
                  onChange={(e) => setFormData({ ...formData, term_english: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-gray-300 mb-1">中文 Definition *</label>
                <textarea
                  value={formData.definition_chinese}
                  onChange={(e) => setFormData({ ...formData, definition_chinese: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">Pinyin Definition</label>
                <textarea
                  value={formData.definition_pinyin}
                  onChange={(e) => setFormData({ ...formData, definition_pinyin: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">English Definition *</label>
                <textarea
                  value={formData.definition_english}
                  onChange={(e) => setFormData({ ...formData, definition_english: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-gray-300 mb-1">中文 Example (Optional)</label>
                <textarea
                  value={formData.example_chinese}
                  onChange={(e) => setFormData({ ...formData, example_chinese: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">Pinyin Example</label>
                <textarea
                  value={formData.example_pinyin}
                  onChange={(e) => setFormData({ ...formData, example_pinyin: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">English Example</label>
                <textarea
                  value={formData.example_english}
                  onChange={(e) => setFormData({ ...formData, example_english: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              onClick={handleSave}
              className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700"
            >
              {editingTerm ? 'Update' : 'Create'}
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingTerm(null);
                resetForm();
              }}
              className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="bg-gray-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-white">Subject</th>
                <th className="px-4 py-3 text-left text-white">Term</th>
                <th className="px-4 py-3 text-left text-white">Definition</th>
                <th className="px-4 py-3 text-left text-white">Category</th>
                <th className="px-4 py-3 text-center text-white">Level</th>
                <th className="px-4 py-3 text-center text-white">Views</th>
                <th className="px-4 py-3 text-center text-white">Status</th>
                <th className="px-4 py-3 text-center text-white">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {filteredTerms.map((term) => (
                <tr key={term.id} className="hover:bg-gray-750">
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${subjectColors[term.subject]}`}>
                      {term.subject}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-white font-medium">{term.term_chinese}</div>
                    <div className="text-gray-400 text-sm italic">{term.term_pinyin}</div>
                    <div className="text-gray-500 text-sm">{term.term_english}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-gray-300 text-sm line-clamp-2">{term.definition_english}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-300">{term.category}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded text-xs ${
                      term.difficulty_level === 'basic' ? 'bg-green-900 text-green-200' :
                      term.difficulty_level === 'intermediate' ? 'bg-yellow-900 text-yellow-200' :
                      'bg-red-900 text-red-200'
                    }`}>
                      {term.difficulty_level}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-gray-300">{term.usage_count}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded text-xs ${
                      term.is_active ? 'bg-green-900 text-green-200' : 'bg-gray-700 text-gray-400'
                    }`}>
                      {term.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-center">
                      <button
                        onClick={() => handleEdit(term)}
                        className="text-blue-400 hover:text-blue-300"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(term.id)}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredTerms.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            No terms found
          </div>
        )}
      </div>

      <div className="mt-4 text-gray-400 text-sm">
        Total: {filteredTerms.length} terms
      </div>
    </div>
  );
}
