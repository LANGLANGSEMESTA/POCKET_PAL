import { useState, useEffect } from 'react';
import { Upload, Database, Filter, Search, Eye, Trash2, Download } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import QuestionBankUploader from './QuestionBankUploader';
import LaTeXPreview from './LaTeXPreview';
import type { QuestionBankItem } from '../../lib/questionBankParser';

type ViewMode = 'upload' | 'browse';

interface QuestionFilter {
  mainCategory: string;
  subTopic: string;
  difficulty: string;
  searchQuery: string;
}

export default function HighVolumeQuestionBank() {
  const [viewMode, setViewMode] = useState<ViewMode>('upload');
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [filteredQuestions, setFilteredQuestions] = useState<QuestionBankItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [previewQuestion, setPreviewQuestion] = useState<QuestionBankItem | null>(null);

  const [categories, setCategories] = useState<string[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [difficulties] = useState<string[]>(['Easy', 'Medium', 'Hard', 'Expert']);

  const [filter, setFilter] = useState<QuestionFilter>({
    mainCategory: '',
    subTopic: '',
    difficulty: '',
    searchQuery: ''
  });

  useEffect(() => {
    if (viewMode === 'browse') {
      loadQuestions();
    }
  }, [viewMode]);

  useEffect(() => {
    applyFilters();
  }, [questions, filter]);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('question_bank')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(500);

      if (error) throw error;

      setQuestions(data || []);

      const uniqueCategories = [...new Set(data?.map(q => q.main_category).filter(Boolean) || [])];
      const uniqueTopics = [...new Set(data?.map(q => q.sub_topic).filter(Boolean) || [])];

      setCategories(uniqueCategories);
      setTopics(uniqueTopics);
    } catch (error) {
      console.error('Error loading questions:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...questions];

    if (filter.mainCategory) {
      filtered = filtered.filter(q => q.main_category === filter.mainCategory);
    }

    if (filter.subTopic) {
      filtered = filtered.filter(q => q.sub_topic === filter.subTopic);
    }

    if (filter.difficulty) {
      filtered = filtered.filter(q => q.difficulty === filter.difficulty);
    }

    if (filter.searchQuery) {
      const query = filter.searchQuery.toLowerCase();
      filtered = filtered.filter(q =>
        q.external_id?.toLowerCase().includes(query) ||
        q.question_en?.toLowerCase().includes(query) ||
        q.question_zh?.toLowerCase().includes(query) ||
        q.question_py?.toLowerCase().includes(query)
      );
    }

    setFilteredQuestions(filtered);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;

    try {
      const { error } = await supabase
        .from('question_bank')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;

      setQuestions(prev => prev.filter(q => q.id !== id));
    } catch (error) {
      console.error('Error deleting question:', error);
      alert('Failed to delete question');
    }
  };

  const exportToJSON = () => {
    const dataStr = JSON.stringify(filteredQuestions, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `question-bank-export-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
            Question Bank Manager
          </h1>
          <p className="text-gray-400">High-volume bilingual question management with LaTeX support</p>
        </div>

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setViewMode('upload')}
            className={`
              flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all
              ${viewMode === 'upload'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }
            `}
          >
            <Upload className="w-5 h-5" />
            Upload Center
          </button>
          <button
            onClick={() => setViewMode('browse')}
            className={`
              flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all
              ${viewMode === 'browse'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }
            `}
          >
            <Database className="w-5 h-5" />
            Question Bank ({questions.length})
          </button>
        </div>

        {viewMode === 'upload' && (
          <div className="bg-gray-800 rounded-xl p-6 shadow-2xl">
            <QuestionBankUploader />
          </div>
        )}

        {viewMode === 'browse' && (
          <div className="space-y-6">
            <div className="bg-gray-800 rounded-xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <Filter className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-semibold">Filters</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Search
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="text"
                      value={filter.searchQuery}
                      onChange={e => setFilter(prev => ({ ...prev, searchQuery: e.target.value }))}
                      placeholder="Search by ID or content..."
                      className="w-full pl-10 pr-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Category
                  </label>
                  <select
                    value={filter.mainCategory}
                    onChange={e => setFilter(prev => ({ ...prev, mainCategory: e.target.value }))}
                    className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">All Categories</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Sub-Topic
                  </label>
                  <select
                    value={filter.subTopic}
                    onChange={e => setFilter(prev => ({ ...prev, subTopic: e.target.value }))}
                    className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">All Topics</option>
                    {topics.map(topic => (
                      <option key={topic} value={topic}>{topic}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Difficulty
                  </label>
                  <select
                    value={filter.difficulty}
                    onChange={e => setFilter(prev => ({ ...prev, difficulty: e.target.value }))}
                    className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">All Levels</option>
                    {difficulties.map(diff => (
                      <option key={diff} value={diff}>{diff}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-gray-700">
                <p className="text-sm text-gray-400">
                  Showing {filteredQuestions.length} of {questions.length} questions
                </p>
                <button
                  onClick={exportToJSON}
                  disabled={filteredQuestions.length === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-700 disabled:text-gray-500 rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Export JSON
                </button>
              </div>
            </div>

            <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden">
              {loading ? (
                <div className="p-12 text-center">
                  <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-gray-400">Loading questions...</p>
                </div>
              ) : filteredQuestions.length === 0 ? (
                <div className="p-12 text-center">
                  <Database className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400">No questions found</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-900">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">ID</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">Category</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">Sub-Topic</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">Difficulty</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">Preview</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {filteredQuestions.map((q) => (
                        <tr key={q.id} className="hover:bg-gray-750 transition-colors">
                          <td className="px-4 py-3 text-sm font-mono text-blue-400">
                            {q.external_id || q.id}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-300">
                            {q.main_category}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-300">
                            {q.sub_topic}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`
                              px-2 py-1 text-xs font-semibold rounded-full
                              ${q.difficulty === 'Easy' ? 'bg-green-900 text-green-300' : ''}
                              ${q.difficulty === 'Medium' ? 'bg-yellow-900 text-yellow-300' : ''}
                              ${q.difficulty === 'Hard' ? 'bg-orange-900 text-orange-300' : ''}
                              ${q.difficulty === 'Expert' ? 'bg-red-900 text-red-300' : ''}
                            `}>
                              {q.difficulty}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-400 max-w-md truncate">
                            {q.question_en || q.question_zh || 'No preview'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setPreviewQuestion(q)}
                                className="p-2 text-blue-400 hover:bg-blue-900 rounded-lg transition-colors"
                                title="Preview"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => q.id && handleDelete(q.id)}
                                className="p-2 text-red-400 hover:bg-red-900 rounded-lg transition-colors"
                                title="Delete"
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
              )}
            </div>
          </div>
        )}

        {previewQuestion && (
          <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-6 z-50">
            <div className="bg-gray-800 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-8">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-2xl font-bold mb-2">{previewQuestion.external_id || previewQuestion.id}</h3>
                  <div className="flex gap-2">
                    <span className="px-3 py-1 bg-blue-900 text-blue-300 text-xs font-semibold rounded-full">
                      {previewQuestion.main_category}
                    </span>
                    <span className="px-3 py-1 bg-purple-900 text-purple-300 text-xs font-semibold rounded-full">
                      {previewQuestion.sub_topic}
                    </span>
                    <span className="px-3 py-1 bg-yellow-900 text-yellow-300 text-xs font-semibold rounded-full">
                      {previewQuestion.difficulty}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setPreviewQuestion(null)}
                  className="text-gray-400 hover:text-white text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="space-y-6">
                {previewQuestion.question_zh && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">Chinese</h4>
                    <div className="bg-gray-900 rounded-lg p-4 text-lg">
                      <LaTeXPreview content={previewQuestion.question_zh} />
                    </div>
                  </div>
                )}

                {previewQuestion.question_py && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">Pinyin</h4>
                    <div className="bg-gray-900 rounded-lg p-4">
                      <LaTeXPreview content={previewQuestion.question_py} />
                    </div>
                  </div>
                )}

                {previewQuestion.question_en && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">English</h4>
                    <div className="bg-gray-900 rounded-lg p-4">
                      <LaTeXPreview content={previewQuestion.question_en} />
                    </div>
                  </div>
                )}

                {previewQuestion.options && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">Answer Options</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(previewQuestion.options).map(([key, value]) => (
                        <div
                          key={key}
                          className={`
                            p-4 rounded-lg border-2
                            ${key === previewQuestion.answer
                              ? 'border-green-500 bg-green-900 bg-opacity-20'
                              : 'border-gray-700 bg-gray-900'
                            }
                          `}
                        >
                          <div className="font-semibold text-blue-400 mb-1">{key}</div>
                          <LaTeXPreview content={String(value)} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewQuestion.explanation_en && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">Explanation</h4>
                    <div className="bg-gray-900 rounded-lg p-4">
                      <LaTeXPreview content={previewQuestion.explanation_en} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
