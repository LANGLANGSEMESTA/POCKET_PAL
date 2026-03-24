import { useState, useEffect } from 'react';
import { Upload, Database, CheckCircle, AlertCircle, Trash2, Eye, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { parseDocxQuestions } from '../../lib/docxParser';
import { useLanguage } from '../../contexts/LanguageContext';

interface QuestionBankStats {
  total: number;
  bySubject: Record<string, number>;
  byCategory: Record<string, number>;
  byDifficulty: Record<string, number>;
}

export default function QuestionBankManager() {
  const { language } = useLanguage();
  const [stats, setStats] = useState<QuestionBankStats | null>(null);
  const [uploading, setUploading] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState('Mathematics');
  const [selectedCategory, setSelectedCategory] = useState('Algebra and Functions');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{
    success: number;
    failed: number;
    errors: string[];
  }>({ success: 0, failed: 0, errors: [] });

  const categories = {
    Mathematics: [
      'Algebra and Functions',
      'Calculus',
      'Geometry and Vectors',
      'Probability and Statistics',
    ],
    Physics: ['Mechanics', 'Thermodynamics', 'Electromagnetism', 'Optics'],
    Chemistry: ['Organic', 'Inorganic', 'Physical Chemistry', 'Analytical'],
  };

  const t = {
    en: {
      title: 'Question Bank Manager',
      subtitle: 'Upload and manage exam questions',
      stats: 'Statistics',
      total: 'Total Questions',
      bySubject: 'By Subject',
      byCategory: 'By Category',
      byDifficulty: 'By Difficulty',
      bulkUpload: 'Bulk Upload',
      selectSubject: 'Select Subject',
      selectCategory: 'Select Category',
      uploadFile: 'Upload DOCX File',
      processing: 'Processing...',
      fileWillBeParsed: 'File will be parsed and uploaded to question bank',
      fileSelected: 'File selected - processing...',
      formatDocx: 'Format: .docx (Microsoft Word)',
      uploadResults: 'Upload Results',
      successful: 'Successful',
      failed: 'Failed',
      errors: 'Errors',
      fileFormatError: 'File must be in .docx format (Microsoft Word)',
      noQuestionsError: 'No questions were parsed. Please check the file format.',
      formatGuide: 'Format Guide',
      formatExample: 'Simple Format Example:',
      exampleQuestion: `1. If f(x) = 2x + 3, what is f(5)?
A. 10
B. 11
C. 12
D. 13
Answer: D

2. Calculate ∫(3x² + 2x + 1)dx
A. x³ + x² + x + C
B. 3x³ + 2x² + x + C
C. x³ + 2x² + x + C
D. 3x² + x + C
Answer: A`,
      requiredFormat: 'Required format:',
      formatRule1: '• Questions must start with number followed by period (1.)',
      formatRule2: '• Options must be A. B. C. D.',
      formatRule3: '• Must include "Answer: [A/B/C/D]" for each question',
      formatRule4: '• Optional: Add "Difficulty: Easy/Medium/Hard"',
      formatRule5: '• Optional: Add "Category: [category name]"',
    },
    zh: {
      title: '题库管理器',
      subtitle: '上传和管理考试题目',
      stats: '统计信息',
      total: '总题数',
      bySubject: '按科目',
      byCategory: '按类别',
      byDifficulty: '按难度',
      bulkUpload: '批量上传',
      selectSubject: '选择科目',
      selectCategory: '选择类别',
      uploadFile: '上传 DOCX 文件',
      processing: '处理中...',
      fileWillBeParsed: '文件将被解析并上传到题库',
      fileSelected: '文件已选择 - 正在处理...',
      formatDocx: '格式：.docx (Microsoft Word)',
      uploadResults: '上传结果',
      successful: '成功',
      failed: '失败',
      errors: '错误',
      fileFormatError: '文件必须是 .docx 格式 (Microsoft Word)',
      noQuestionsError: '未解析到任何题目。请检查文件格式。',
      formatGuide: '格式指南',
      formatExample: '简单格式示例：',
      exampleQuestion: `1. 如果 f(x) = 2x + 3，那么 f(5) 等于多少？
A. 10
B. 11
C. 12
D. 13
答案: D

2. 计算 ∫(3x² + 2x + 1)dx
A. x³ + x² + x + C
B. 3x³ + 2x² + x + C
C. x³ + 2x² + x + C
D. 3x² + x + C
答案: A`,
      requiredFormat: '必需格式：',
      formatRule1: '• 题目必须以数字和句点开始 (1.)',
      formatRule2: '• 选项必须是 A. B. C. D.',
      formatRule3: '• 每题必须包含 "答案: [A/B/C/D]"',
      formatRule4: '• 可选：添加 "难度: 简单/中等/困难"',
      formatRule5: '• 可选：添加 "类别: [类别名称]"',
    },
  };

  const text = t[language];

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
        errors: [text.fileFormatError],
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
        throw new Error(text.noQuestionsError);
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
    const confirmMsg = language === 'zh'
      ? `删除 ${selectedCategory} 的所有题目？此操作无法撤销！`
      : `Delete all questions from ${selectedCategory}? This cannot be undone!`;

    if (!confirm(confirmMsg)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('question_bank')
        .delete()
        .eq('subject', selectedSubject)
        .eq('category', selectedCategory);

      if (error) throw error;

      const successMsg = language === 'zh' ? '类别已删除' : 'Category deleted successfully';
      alert(successMsg);
      await loadStats();
    } catch (error) {
      console.error('Error clearing category:', error);
      const errorMsg = language === 'zh' ? '删除类别失败' : 'Failed to delete category';
      alert(errorMsg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{text.title}</h2>
          <p className="text-gray-600">{text.subtitle}</p>
        </div>
        <Database className="w-8 h-8 text-blue-600" />
      </div>

      {/* Stats Dashboard */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 border border-blue-200">
            <div className="text-sm font-medium text-blue-600">{text.total}</div>
            <div className="text-3xl font-bold text-blue-900 mt-2">{stats.total}</div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6 border border-green-200">
            <div className="text-sm font-medium text-green-600">
              {language === 'zh' ? '简单' : 'Easy'}
            </div>
            <div className="text-3xl font-bold text-green-900 mt-2">
              {stats.byDifficulty['Easy'] || 0}
            </div>
          </div>

          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg p-6 border border-yellow-200">
            <div className="text-sm font-medium text-yellow-600">
              {language === 'zh' ? '中等' : 'Medium'}
            </div>
            <div className="text-3xl font-bold text-yellow-900 mt-2">
              {stats.byDifficulty['Medium'] || 0}
            </div>
          </div>

          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-6 border border-red-200">
            <div className="text-sm font-medium text-red-600">
              {language === 'zh' ? '困难' : 'Hard'}
            </div>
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
            {text.byCategory}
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
        <h3 className="font-semibold text-gray-900 mb-4">{text.bulkUpload}</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {text.selectSubject}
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
              {text.selectCategory}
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
              {uploading ? text.processing : (selectedFile || text.uploadFile)}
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
            {selectedFile ? text.fileSelected : text.fileWillBeParsed}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {text.formatDocx}
          </p>
        </div>

        {uploading && (
          <div className="mt-4 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="text-gray-600 mt-2">{text.processing}</p>
          </div>
        )}

        {uploadStatus.success > 0 && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center gap-2 text-green-800">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">
                {text.successful}: {uploadStatus.success}
              </span>
            </div>
            {uploadStatus.failed > 0 && (
              <div className="mt-2 text-sm text-red-600">
                {text.failed}: {uploadStatus.failed}
              </div>
            )}
          </div>
        )}

        {uploadStatus.errors.length > 0 && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-2 text-red-800 mb-2">
              <AlertCircle className="w-5 h-5" />
              <span className="font-medium">{text.errors}:</span>
            </div>
            <div className="max-h-40 overflow-y-auto text-sm text-red-700 space-y-1">
              {uploadStatus.errors.map((err, idx) => (
                <div key={idx}>{err}</div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Format Guide */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
        <h3 className="font-semibold text-gray-900 mb-4">{text.formatGuide}</h3>

        <div className="bg-white rounded-lg p-4 mb-4">
          <p className="font-medium text-gray-900 mb-2">{text.formatExample}</p>
          <pre className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded border border-gray-200">
{text.exampleQuestion}
          </pre>
        </div>

        <div className="bg-white rounded-lg p-4">
          <p className="font-medium text-gray-900 mb-2">{text.requiredFormat}</p>
          <ul className="text-sm text-gray-700 space-y-1">
            <li>{text.formatRule1}</li>
            <li>{text.formatRule2}</li>
            <li>{text.formatRule3}</li>
            <li>{text.formatRule4}</li>
            <li>{text.formatRule5}</li>
          </ul>
        </div>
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
