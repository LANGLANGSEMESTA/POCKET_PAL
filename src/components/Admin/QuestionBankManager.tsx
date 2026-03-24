import { useState, useEffect } from 'react';
import { Upload, Database, CheckCircle, AlertCircle, Trash2, Eye, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { parseDocxQuestions } from '../../lib/docxParser';

interface QuestionBankStats {
  total: number;
  bySubject: Record<string, number>;
  byCategory: Record<string, number>;
  byDifficulty: Record<string, number>;
}

export default function QuestionBankManager() {
  const [stats, setStats] = useState<QuestionBankStats | null>(null);
  const [uploading, setUploading] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState('Mathematics');
  const [selectedCategory, setSelectedCategory] = useState('Algebra dan Fungsi');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{
    success: number;
    failed: number;
    errors: string[];
  }>({ success: 0, failed: 0, errors: [] });

  const categories = {
    Mathematics: [
      'Algebra dan Fungsi',
      'Kalkulus',
      'Geometri dan Vektor',
      'Probabilitas dan Statistika',
    ],
    Physics: ['Mechanics', 'Thermodynamics', 'Electromagnetism', 'Optics'],
    Chemistry: ['Organic', 'Inorganic', 'Physical Chemistry', 'Analytical'],
  };

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const { data, error } = await supabase
        .from('question_bank')
        .select('subject, category, difficulty');

      if (error) throw error;

      const stats: QuestionBankStats = {
        total: data?.length || 0,
        bySubject: {},
        byCategory: {},
        byDifficulty: {},
      };

      data?.forEach((q) => {
        stats.bySubject[q.subject] = (stats.bySubject[q.subject] || 0) + 1;
        stats.byCategory[q.category] = (stats.byCategory[q.category] || 0) + 1;
        stats.byDifficulty[q.difficulty] = (stats.byDifficulty[q.difficulty] || 0) + 1;
      });

      setStats(stats);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    console.log('File selected:', file);

    if (!file) {
      console.log('No file selected');
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file.name);

    if (!file.name.endsWith('.docx')) {
      setUploadStatus({
        success: 0,
        failed: 0,
        errors: ['File harus berformat .docx (Microsoft Word)'],
      });
      e.target.value = '';
      setSelectedFile(null);
      return;
    }

    console.log('Starting upload process for:', file.name);
    setUploading(true);
    setUploadStatus({ success: 0, failed: 0, errors: [] });

    try {
      console.log('Parsing DOCX file...');
      const questions = await parseDocxQuestions(file);
      console.log(`Parsed ${questions.length} questions from file:`, questions);

      if (questions.length === 0) {
        throw new Error('Tidak ada soal yang berhasil di-parse. Pastikan format file sesuai dengan panduan.');
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      console.log('Starting database insert for', questions.length, 'questions');
      let successCount = 0;
      let failedCount = 0;
      const errors: string[] = [];

      for (const q of questions) {
        try {
          const { error } = await supabase.from('question_bank').insert({
            subject: selectedSubject,
            category: q.category || selectedCategory,
            difficulty: q.difficulty || 'Medium',
            chinese_text: q.chinese_text,
            option_a_chinese: q.option_a_chinese,
            option_b_chinese: q.option_b_chinese,
            option_c_chinese: q.option_c_chinese,
            option_d_chinese: q.option_d_chinese,
            correct_answer: q.correct_answer,
            created_by: user.id,
          });

          if (error) {
            failedCount++;
            errors.push(`Q${q.question_number}: ${error.message}`);
            console.error(`Failed to insert Q${q.question_number}:`, error);
          } else {
            successCount++;
            console.log(`Successfully inserted Q${q.question_number}`);
          }
        } catch (err) {
          failedCount++;
          const errorMsg = err instanceof Error ? err.message : 'Unknown error';
          errors.push(`Q${q.question_number}: ${errorMsg}`);
          console.error(`Exception inserting Q${q.question_number}:`, err);
        }
      }

      console.log('Upload complete:', { successCount, failedCount });
      setUploadStatus({ success: successCount, failed: failedCount, errors });
      await loadStats();
    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus({
        success: 0,
        failed: 0,
        errors: [error instanceof Error ? error.message : 'Upload failed'],
      });
    } finally {
      setUploading(false);
      setSelectedFile(null);
      e.target.value = '';
    }
  };

  const handleClearCategory = async () => {
    if (!confirm(`Hapus semua soal dari ${selectedCategory}? Ini tidak bisa dibatalkan!`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('question_bank')
        .delete()
        .eq('subject', selectedSubject)
        .eq('category', selectedCategory);

      if (error) throw error;

      alert('Kategori berhasil dihapus');
      await loadStats();
    } catch (error) {
      console.error('Error clearing category:', error);
      alert('Gagal menghapus kategori');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Question Bank Manager</h2>
          <p className="text-gray-600">Upload soal bulk per kategori - sistem auto-generate exam</p>
        </div>
        <Database className="w-8 h-8 text-blue-600" />
      </div>

      {/* Stats Dashboard */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 border border-blue-200">
            <div className="text-sm font-medium text-blue-600">Total Questions</div>
            <div className="text-3xl font-bold text-blue-900 mt-2">{stats.total}</div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6 border border-green-200">
            <div className="text-sm font-medium text-green-600">Easy</div>
            <div className="text-3xl font-bold text-green-900 mt-2">
              {stats.byDifficulty['Easy'] || 0}
            </div>
          </div>

          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg p-6 border border-yellow-200">
            <div className="text-sm font-medium text-yellow-600">Medium</div>
            <div className="text-3xl font-bold text-yellow-900 mt-2">
              {stats.byDifficulty['Medium'] || 0}
            </div>
          </div>

          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-6 border border-red-200">
            <div className="text-sm font-medium text-red-600">Hard</div>
            <div className="text-3xl font-bold text-red-900 mt-2">
              {stats.byDifficulty['Hard'] || 0}
            </div>
          </div>
        </div>
      )}

      {/* Category Stats */}
      {stats && Object.keys(stats.byCategory).length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Distribusi per Kategori
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(stats.byCategory).map(([cat, count]) => (
              <div key={cat} className="bg-gray-50 rounded-lg p-4">
                <div className="text-xs text-gray-600 truncate">{cat}</div>
                <div className="text-2xl font-bold text-gray-900">{count}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload Section */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Bulk Upload Soal</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="Mathematics">Mathematics</option>
              <option value="Physics">Physics</option>
              <option value="Chemistry">Chemistry</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category (Default jika tidak ada di file)
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {categories[selectedSubject as keyof typeof categories]?.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <label className="cursor-pointer">
            <span className="text-blue-600 font-medium hover:text-blue-700">
              {selectedFile ? selectedFile : 'Upload DOCX File'}
            </span>
            <input
              type="file"
              accept=".docx"
              onChange={handleBulkUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
          <p className="text-sm text-gray-600 mt-2">
            {selectedFile ? 'File selected - processing...' : 'File akan di-parse dan upload ke question bank'}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Format: .docx (Microsoft Word)
          </p>
        </div>

        {uploading && (
          <div className="mt-4 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="text-gray-600 mt-2">Uploading questions...</p>
          </div>
        )}

        {uploadStatus.success > 0 && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center gap-2 text-green-800">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">
                Success: {uploadStatus.success} soal berhasil di-upload
              </span>
            </div>
            {uploadStatus.failed > 0 && (
              <div className="mt-2 text-sm text-red-600">
                Failed: {uploadStatus.failed} soal gagal
              </div>
            )}
          </div>
        )}

        {uploadStatus.errors.length > 0 && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-2 text-red-800 mb-2">
              <AlertCircle className="w-5 h-5" />
              <span className="font-medium">Errors:</span>
            </div>
            <div className="max-h-40 overflow-y-auto text-sm text-red-700 space-y-1">
              {uploadStatus.errors.map((err, idx) => (
                <div key={idx}>{err}</div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Composition Rules Reference */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-4">
          Mathematics Exam Composition (48 soal)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="bg-white rounded-lg p-4">
            <div className="font-medium text-gray-900">Algebra dan Fungsi</div>
            <div className="text-gray-600">17 soal (35%)</div>
            <div className="text-xs text-gray-500 mt-1">
              Easy: 35% | Medium: 45% | Hard: 20%
            </div>
          </div>
          <div className="bg-white rounded-lg p-4">
            <div className="font-medium text-gray-900">Kalkulus</div>
            <div className="text-gray-600">14 soal (30%)</div>
            <div className="text-xs text-gray-500 mt-1">
              Easy: 30% | Medium: 50% | Hard: 20%
            </div>
          </div>
          <div className="bg-white rounded-lg p-4">
            <div className="font-medium text-gray-900">Geometri dan Vektor</div>
            <div className="text-gray-600">10 soal (20%)</div>
            <div className="text-xs text-gray-500 mt-1">
              Easy: 40% | Medium: 40% | Hard: 20%
            </div>
          </div>
          <div className="bg-white rounded-lg p-4">
            <div className="font-medium text-gray-900">Probabilitas dan Statistika</div>
            <div className="text-gray-600">7 soal (15%)</div>
            <div className="text-xs text-gray-500 mt-1">
              Easy: 45% | Medium: 40% | Hard: 15%
            </div>
          </div>
        </div>
        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
          <strong>Rekomendasi:</strong> Upload minimal 100-200 soal per kategori untuk variasi maksimal
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <h3 className="font-semibold text-red-900 mb-4 flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          Danger Zone
        </h3>
        <button
          onClick={handleClearCategory}
          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
        >
          <Trash2 className="w-4 h-4" />
          Clear Category: {selectedCategory}
        </button>
        <p className="text-sm text-red-700 mt-2">
          Akan menghapus semua soal dari {selectedSubject} - {selectedCategory}
        </p>
      </div>
    </div>
  );
}
