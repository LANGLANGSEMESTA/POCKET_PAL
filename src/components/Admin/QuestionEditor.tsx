import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';
import { Plus, CreditCard as Edit, Trash2, Save, X, FileText, Search, Upload, Image as ImageIcon, Download, Filter, CheckSquare, Square, Copy, File } from 'lucide-react';
import { parseDocxQuestions } from '../../lib/docxParser';

interface Question {
  id: string;
  set_id: string;
  question_number: number;
  chinese_text: string;
  pinyin_text?: string;
  english_text?: string;
  option_a_chinese: string;
  option_a_english?: string;
  option_b_chinese: string;
  option_b_english?: string;
  option_c_chinese: string;
  option_c_english?: string;
  option_d_chinese: string;
  option_d_english?: string;
  correct_answer: string;
  explanation_chinese?: string;
  explanation_english?: string;
  category?: string;
  difficulty?: string;
  image_url?: string;
}

interface QuestionSet {
  id: string;
  set_number: number;
  title: string;
}

export function QuestionEditor() {
  const [sets, setSets] = useState<QuestionSet[]>([]);
  const [selectedSetId, setSelectedSetId] = useState<string>('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<string>('');
  const [selectedQuestions, setSelectedQuestions] = useState<Set<string>>(new Set());
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [categories, setCategories] = useState<string[]>([]);

  const emptyQuestion: Partial<Question> = {
    question_number: 1,
    chinese_text: '',
    pinyin_text: '',
    english_text: '',
    option_a_chinese: '',
    option_a_english: '',
    option_b_chinese: '',
    option_b_english: '',
    option_c_chinese: '',
    option_c_english: '',
    option_d_chinese: '',
    option_d_english: '',
    correct_answer: 'A',
    explanation_chinese: '',
    explanation_english: '',
    category: '',
    difficulty: 'Medium',
  };

  useEffect(() => {
    loadSets();
  }, []);

  useEffect(() => {
    if (selectedSetId) {
      loadQuestions();
    }
  }, [selectedSetId]);

  const loadSets = async () => {
    const { data } = await supabase
      .from('question_sets')
      .select('id, set_number, title')
      .eq('is_active', true)
      .order('set_number');

    setSets(data || []);
    setLoading(false);
  };

  const loadQuestions = async () => {
    const { data } = await supabase
      .from('questions')
      .select('*')
      .eq('set_id', selectedSetId)
      .order('question_number');

    setQuestions(data || []);

    const uniqueCategories = [...new Set(data?.map(q => q.category).filter(Boolean))] as string[];
    setCategories(uniqueCategories);
  };

  const handleSave = async (question: Partial<Question>) => {
    const questionData = { ...question, set_id: selectedSetId };

    if (question.id) {
      const { error } = await supabase
        .from('questions')
        .update(questionData)
        .eq('id', question.id);

      if (error) {
        alert('Error updating question: ' + error.message);
        return;
      }
    } else {
      const { error } = await supabase
        .from('questions')
        .insert([questionData]);

      if (error) {
        alert('Error creating question: ' + error.message);
        return;
      }
    }

    setEditingQuestion(null);
    setIsCreating(false);
    loadQuestions();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;

    const { error } = await supabase
      .from('questions')
      .delete()
      .eq('id', id);

    if (error) {
      alert('Error deleting question: ' + error.message);
      return;
    }

    loadQuestions();
  };

  const handleBulkDelete = async () => {
    if (selectedQuestions.size === 0) {
      alert('No questions selected');
      return;
    }

    if (!confirm(`Are you sure you want to delete ${selectedQuestions.size} questions?`)) return;

    const { error } = await supabase
      .from('questions')
      .delete()
      .in('id', Array.from(selectedQuestions));

    if (error) {
      alert('Error deleting questions: ' + error.message);
      return;
    }

    setSelectedQuestions(new Set());
    loadQuestions();
  };

  const handleBulkDuplicate = async () => {
    if (selectedQuestions.size === 0) {
      alert('No questions selected');
      return;
    }

    const questionsToDuplicate = questions.filter(q => selectedQuestions.has(q.id));
    const duplicates = questionsToDuplicate.map(q => {
      const { id, ...questionData } = q;
      return {
        ...questionData,
        question_number: q.question_number + 1000,
        chinese_text: `${q.chinese_text} (Copy)`,
      };
    });

    const { error } = await supabase
      .from('questions')
      .insert(duplicates);

    if (error) {
      alert('Error duplicating questions: ' + error.message);
      return;
    }

    setSelectedQuestions(new Set());
    loadQuestions();
  };

  const toggleQuestionSelection = (id: string) => {
    const newSelected = new Set(selectedQuestions);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedQuestions(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedQuestions.size === filteredQuestions.length) {
      setSelectedQuestions(new Set());
    } else {
      setSelectedQuestions(new Set(filteredQuestions.map(q => q.id)));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedSetId) return;

    setImporting(true);
    setImportStatus('Reading file...');

    try {
      const text = await file.text();
      const lines = text.split('\n').filter(line => line.trim());

      if (lines.length < 2) {
        throw new Error('File must contain at least a header row and one data row');
      }

      const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
      const rows = lines.slice(1);

      setImportStatus(`Processing ${rows.length} questions...`);

      const questionsToInsert = rows.map((row, index) => {
        const values = row.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
        const question: any = { set_id: selectedSetId };

        headers.forEach((header, i) => {
          const value = values[i] || '';

          if (header === 'question_number') {
            question.question_number = parseInt(value) || (index + 1);
          } else if (header === 'correct_answer') {
            question.correct_answer = value.toUpperCase();
          } else if (header === 'difficulty') {
            question.difficulty = value || 'Medium';
          } else {
            question[header] = value;
          }
        });

        if (!question.chinese_text || !question.correct_answer) {
          throw new Error(`Row ${index + 2}: Missing required fields (chinese_text or correct_answer)`);
        }

        if (!question.option_a_chinese) question.option_a_chinese = '';
        if (!question.option_b_chinese) question.option_b_chinese = '';
        if (!question.option_c_chinese) question.option_c_chinese = '';
        if (!question.option_d_chinese) question.option_d_chinese = '';
        if (!question.pinyin_text) question.pinyin_text = '';
        if (!question.english_text) question.english_text = '';
        if (!question.option_a_english) question.option_a_english = '';
        if (!question.option_b_english) question.option_b_english = '';
        if (!question.option_c_english) question.option_c_english = '';
        if (!question.option_d_english) question.option_d_english = '';
        if (!question.explanation_chinese) question.explanation_chinese = '';
        if (!question.explanation_english) question.explanation_english = '';
        if (!question.category) question.category = '';
        if (!question.difficulty) question.difficulty = 'Medium';

        return question;
      });

      const { error } = await supabase
        .from('questions')
        .insert(questionsToInsert);

      if (error) throw error;

      setImportStatus(`Successfully imported ${questionsToInsert.length} questions!`);
      setTimeout(() => {
        setImportStatus('');
        setImporting(false);
        loadQuestions();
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

  const handleDocxUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedSetId) return;

    setImporting(true);
    setImportStatus('Reading DOCX file...');

    try {
      const parsedQuestions = await parseDocxQuestions(file);

      if (parsedQuestions.length === 0) {
        throw new Error('No questions found in the document');
      }

      setImportStatus(`Processing ${parsedQuestions.length} questions...`);

      const questionsToInsert = parsedQuestions.map((q) => ({
        set_id: selectedSetId,
        question_number: q.question_number,
        chinese_text: q.chinese_text,
        pinyin_text: '',
        english_text: '',
        option_a_chinese: q.option_a_chinese,
        option_a_english: '',
        option_b_chinese: q.option_b_chinese,
        option_b_english: '',
        option_c_chinese: q.option_c_chinese,
        option_c_english: '',
        option_d_chinese: q.option_d_chinese,
        option_d_english: '',
        correct_answer: q.correct_answer,
        explanation_chinese: '',
        explanation_english: '',
        category: q.category || '',
        difficulty: q.difficulty || 'Medium',
      }));

      const { error } = await supabase
        .from('questions')
        .insert(questionsToInsert);

      if (error) throw error;

      setImportStatus(`Successfully imported ${questionsToInsert.length} questions from DOCX!`);
      setTimeout(() => {
        setImportStatus('');
        setImporting(false);
        loadQuestions();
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

  const filteredQuestions = questions.filter((q) => {
    const matchesSearch =
      q.chinese_text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (q.category && q.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (q.english_text && q.english_text.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDifficulty = filterDifficulty === 'all' || q.difficulty === filterDifficulty;
    const matchesCategory = filterCategory === 'all' || q.category === filterCategory;

    return matchesSearch && matchesDifficulty && matchesCategory;
  });

  const handleExportCSV = () => {
    if (questions.length === 0) {
      alert('No questions to export');
      return;
    }

    const headers = [
      'question_number',
      'chinese_text',
      'pinyin_text',
      'english_text',
      'option_a_chinese',
      'option_a_english',
      'option_b_chinese',
      'option_b_english',
      'option_c_chinese',
      'option_c_english',
      'option_d_chinese',
      'option_d_english',
      'correct_answer',
      'explanation_chinese',
      'explanation_english',
      'category',
      'difficulty',
      'image_url'
    ];

    const escapeCSV = (value: any) => {
      if (value === null || value === undefined) return '';
      const str = String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = questions.map(q => [
      q.question_number,
      q.chinese_text,
      q.pinyin_text || '',
      q.english_text || '',
      q.option_a_chinese,
      q.option_a_english || '',
      q.option_b_chinese,
      q.option_b_english || '',
      q.option_c_chinese,
      q.option_c_english || '',
      q.option_d_chinese,
      q.option_d_english || '',
      q.correct_answer,
      q.explanation_chinese || '',
      q.explanation_english || '',
      q.category || '',
      q.difficulty || '',
      q.image_url || ''
    ].map(escapeCSV).join(','));

    const csv = [headers.join(','), ...rows].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    const selectedSet = sets.find(s => s.id === selectedSetId);
    const filename = `questions_set_${selectedSet?.set_number || 'unknown'}_${new Date().toISOString().split('T')[0]}.csv`;

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return <div className="text-white text-center">Loading questions...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center gap-4">
        <div className="flex-1">
          <label className="block text-sm font-medium text-white mb-2">Select Question Set</label>
          <select
            value={selectedSetId}
            onChange={(e) => setSelectedSetId(e.target.value)}
            className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#d4af37] focus:border-transparent"
          >
            <option value="">-- Select a Set --</option>
            {sets.map((set) => (
              <option key={set.id} value={set.id}>
                Set {set.set_number}: {set.title}
              </option>
            ))}
          </select>
        </div>
        {selectedSetId && (
          <div className="flex gap-3">
            <button
              onClick={handleExportCSV}
              disabled={questions.length === 0}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-5 h-5" />
              Export CSV
            </button>
            <label className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors cursor-pointer">
              <Upload className="w-5 h-5" />
              Import CSV
              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="hidden"
                disabled={importing}
              />
            </label>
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
                setEditingQuestion({ ...emptyQuestion, set_id: selectedSetId } as Question);
                setIsCreating(true);
              }}
              className="flex items-center gap-2 bg-[#d4af37] text-white px-4 py-2 rounded-lg hover:bg-[#c19b2f] transition-colors"
            >
              <Plus className="w-5 h-5" />
              New Question
            </button>
          </div>
        )}
      </div>

      {importStatus && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-lg ${
            importStatus.includes('Error')
              ? 'bg-red-100 text-red-800 border border-red-300'
              : importStatus.includes('Successfully')
              ? 'bg-green-100 text-green-800 border border-green-300'
              : 'bg-blue-100 text-blue-800 border border-blue-300'
          }`}
        >
          {importStatus}
        </motion.div>
      )}

      {selectedSetId && (
        <>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search questions by text or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#d4af37] focus:border-transparent"
              />
            </div>

            <select
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#d4af37] focus:border-transparent"
            >
              <option value="all">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#d4af37] focus:border-transparent"
            >
              <option value="all">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          {selectedQuestions.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-blue-50 border-2 border-blue-300 rounded-lg p-4 flex flex-col md:flex-row items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <CheckSquare className="w-6 h-6 text-blue-600" />
                <span className="font-semibold text-blue-900">
                  {selectedQuestions.size} question(s) selected
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleBulkDuplicate}
                  className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Copy className="w-4 h-4" />
                  Duplicate
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
                <button
                  onClick={() => setSelectedQuestions(new Set())}
                  className="flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
                >
                  <X className="w-4 h-4" />
                  Clear
                </button>
              </div>
            </motion.div>
          )}
        </>
      )}

      {(editingQuestion || isCreating) && (
        <QuestionForm
          question={editingQuestion || (emptyQuestion as Question)}
          onSave={handleSave}
          onCancel={() => {
            setEditingQuestion(null);
            setIsCreating(false);
          }}
        />
      )}

      {selectedSetId && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-white">
              Questions ({filteredQuestions.length})
            </h3>
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-2 bg-white/20 text-white px-4 py-2 rounded-lg hover:bg-white/30 transition-colors"
            >
              {selectedQuestions.size === filteredQuestions.length ? (
                <CheckSquare className="w-5 h-5" />
              ) : (
                <Square className="w-5 h-5" />
              )}
              {selectedQuestions.size === filteredQuestions.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>
          {filteredQuestions.map((question) => (
            <motion.div
              key={question.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-white rounded-lg p-6 shadow-xl transition-all ${
                selectedQuestions.has(question.id) ? 'ring-4 ring-blue-400' : ''
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="flex items-start gap-4 flex-1">
                  <button
                    onClick={() => toggleQuestionSelection(question.id)}
                    className="mt-1"
                  >
                    {selectedQuestions.has(question.id) ? (
                      <CheckSquare className="w-6 h-6 text-blue-600" />
                    ) : (
                      <Square className="w-6 h-6 text-gray-400 hover:text-gray-600" />
                    )}
                  </button>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <FileText className="w-5 h-5 text-[#1a365d]" />
                      <h4 className="text-lg font-bold text-gray-900">
                        Question {question.question_number}
                      </h4>
                      <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">
                        {question.difficulty || 'Medium'}
                      </span>
                      <span className="text-xs px-2 py-1 bg-purple-100 text-purple-800 rounded">
                        {question.category || 'General'}
                      </span>
                    </div>
                  <p className="text-gray-900 font-medium mb-2">{question.chinese_text}</p>
                  {question.pinyin_text && (
                    <p className="text-gray-600 text-sm mb-2">{question.pinyin_text}</p>
                  )}
                  {question.english_text && (
                    <p className="text-blue-700 text-sm mb-3">{question.english_text}</p>
                  )}
                  {question.image_url && (
                    <div className="mb-3">
                      <img
                        src={question.image_url}
                        alt="Question visual"
                        className="max-w-full h-auto rounded-lg border border-gray-300"
                        style={{ maxHeight: '300px' }}
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                    <div className={`p-2 rounded ${question.correct_answer === 'A' ? 'bg-green-50 border border-green-300' : 'bg-gray-50'}`}>
                      <span className="font-semibold">A.</span> {question.option_a_chinese}
                      {question.option_a_english && (
                        <p className="text-xs text-gray-600">{question.option_a_english}</p>
                      )}
                    </div>
                    <div className={`p-2 rounded ${question.correct_answer === 'B' ? 'bg-green-50 border border-green-300' : 'bg-gray-50'}`}>
                      <span className="font-semibold">B.</span> {question.option_b_chinese}
                      {question.option_b_english && (
                        <p className="text-xs text-gray-600">{question.option_b_english}</p>
                      )}
                    </div>
                    <div className={`p-2 rounded ${question.correct_answer === 'C' ? 'bg-green-50 border border-green-300' : 'bg-gray-50'}`}>
                      <span className="font-semibold">C.</span> {question.option_c_chinese}
                      {question.option_c_english && (
                        <p className="text-xs text-gray-600">{question.option_c_english}</p>
                      )}
                    </div>
                    <div className={`p-2 rounded ${question.correct_answer === 'D' ? 'bg-green-50 border border-green-300' : 'bg-gray-50'}`}>
                      <span className="font-semibold">D.</span> {question.option_d_chinese}
                      {question.option_d_english && (
                        <p className="text-xs text-gray-600">{question.option_d_english}</p>
                      )}
                    </div>
                  </div>
                  {question.explanation_chinese && (
                    <div className="p-3 bg-blue-50 rounded border border-blue-200">
                      <p className="text-sm text-blue-900">
                        <span className="font-semibold">Penjelasan:</span> {question.explanation_chinese}
                      </p>
                      {question.explanation_english && (
                        <p className="text-xs text-blue-700 mt-1">{question.explanation_english}</p>
                      )}
                    </div>
                  )}
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => setEditingQuestion(question)}
                    className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                  >
                    <Edit className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleDelete(question.id)}
                    className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function QuestionForm({
  question,
  onSave,
  onCancel,
}: {
  question: Question;
  onSave: (question: Partial<Question>) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<Partial<Question>>(question);
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(question.image_url || null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (JPG or PNG)');
      return;
    }

    setUploading(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('question-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('question-images')
        .getPublicUrl(filePath);

      setFormData({ ...formData, image_url: publicUrl });
      setImagePreview(publicUrl);
    } catch (error: any) {
      alert('Error uploading image: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setFormData({ ...formData, image_url: '' });
    setImagePreview(null);
  };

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
        {question.id ? 'Edit Question' : 'Create New Question'}
      </h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question Number</label>
            <input
              type="number"
              value={formData.question_number}
              onChange={(e) => setFormData({ ...formData, question_number: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
            <select
              value={formData.difficulty || 'Medium'}
              onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <input
              type="text"
              value={formData.category || ''}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              placeholder="e.g., Math, Logic"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Question Text (Chinese)</label>
          <textarea
            value={formData.chinese_text}
            onChange={(e) => setFormData({ ...formData, chinese_text: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
            rows={3}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pinyin (Optional)</label>
            <textarea
              value={formData.pinyin_text || ''}
              onChange={(e) => setFormData({ ...formData, pinyin_text: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              rows={2}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">English Translation (Optional)</label>
            <textarea
              value={formData.english_text || ''}
              onChange={(e) => setFormData({ ...formData, english_text: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              rows={2}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Question Image (Optional)</label>
          <div className="space-y-3">
            {imagePreview ? (
              <div className="relative inline-block">
                <img
                  src={imagePreview}
                  alt="Question preview"
                  className="max-w-full h-auto rounded-lg border border-gray-300"
                  style={{ maxHeight: '200px' }}
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex items-center gap-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer w-fit">
                <ImageIcon className="w-5 h-5" />
                {uploading ? 'Uploading...' : 'Upload Image (JPG/PNG)'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/jpg"
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Option A (Chinese)</label>
              <input
                type="text"
                value={formData.option_a_chinese}
                onChange={(e) => setFormData({ ...formData, option_a_chinese: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Option A (English - Optional)</label>
              <input
                type="text"
                value={formData.option_a_english || ''}
                onChange={(e) => setFormData({ ...formData, option_a_english: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Option B (Chinese)</label>
              <input
                type="text"
                value={formData.option_b_chinese}
                onChange={(e) => setFormData({ ...formData, option_b_chinese: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Option B (English - Optional)</label>
              <input
                type="text"
                value={formData.option_b_english || ''}
                onChange={(e) => setFormData({ ...formData, option_b_english: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Option C (Chinese)</label>
              <input
                type="text"
                value={formData.option_c_chinese}
                onChange={(e) => setFormData({ ...formData, option_c_chinese: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Option C (English - Optional)</label>
              <input
                type="text"
                value={formData.option_c_english || ''}
                onChange={(e) => setFormData({ ...formData, option_c_english: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Option D (Chinese)</label>
              <input
                type="text"
                value={formData.option_d_chinese}
                onChange={(e) => setFormData({ ...formData, option_d_chinese: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Option D (English - Optional)</label>
              <input
                type="text"
                value={formData.option_d_english || ''}
                onChange={(e) => setFormData({ ...formData, option_d_english: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Correct Answer</label>
          <select
            value={formData.correct_answer}
            onChange={(e) => setFormData({ ...formData, correct_answer: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
            required
          >
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
            <option value="D">D</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Explanation (Chinese - Optional)</label>
            <textarea
              value={formData.explanation_chinese || ''}
              onChange={(e) => setFormData({ ...formData, explanation_chinese: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              rows={3}
              placeholder="Explain why this is the correct answer..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Explanation (English - Optional)</label>
            <textarea
              value={formData.explanation_english || ''}
              onChange={(e) => setFormData({ ...formData, explanation_english: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-transparent"
              rows={3}
              placeholder="Explain why this is the correct answer..."
            />
          </div>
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
            Save Question
          </button>
        </div>
      </form>
    </motion.div>
  );
}

export default QuestionEditor;
