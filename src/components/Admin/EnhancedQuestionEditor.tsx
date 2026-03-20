import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { File as FileEdit, Save, X, Trash2, Image as ImageIcon } from 'lucide-react';

interface Question {
  id?: string;
  question_set_id: string;
  chinese_text: string;
  pinyin_text: string;
  english_text: string;
  option_a_chinese: string;
  option_a_pinyin: string;
  option_a_english: string;
  option_b_chinese: string;
  option_b_pinyin: string;
  option_b_english: string;
  option_c_chinese: string;
  option_c_pinyin: string;
  option_c_english: string;
  option_d_chinese: string;
  option_d_pinyin: string;
  option_d_english: string;
  correct_answer: string;
  explanation_chinese: string;
  explanation_pinyin: string;
  explanation_english: string;
  difficulty: string;
  image_url?: string;
  category?: string;
}

interface EnhancedQuestionEditorProps {
  questionSetId: string;
  existingQuestion?: Question;
  onSave: () => void;
  onCancel: () => void;
}

export default function EnhancedQuestionEditor({
  questionSetId,
  existingQuestion,
  onSave,
  onCancel
}: EnhancedQuestionEditorProps) {
  const [question, setQuestion] = useState<Question>(
    existingQuestion || {
      question_set_id: questionSetId,
      chinese_text: '',
      pinyin_text: '',
      english_text: '',
      option_a_chinese: '',
      option_a_pinyin: '',
      option_a_english: '',
      option_b_chinese: '',
      option_b_pinyin: '',
      option_b_english: '',
      option_c_chinese: '',
      option_c_pinyin: '',
      option_c_english: '',
      option_d_chinese: '',
      option_d_pinyin: '',
      option_d_english: '',
      correct_answer: 'A',
      explanation_chinese: '',
      explanation_pinyin: '',
      explanation_english: '',
      difficulty: 'medium',
      image_url: '',
      category: 'grammar'
    }
  );
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleSave = async () => {
    if (!question.chinese_text.trim()) {
      alert('Please enter question text in Chinese');
      return;
    }

    const options = [
      { chinese: question.option_a_chinese, pinyin: question.option_a_pinyin, english: question.option_a_english },
      { chinese: question.option_b_chinese, pinyin: question.option_b_pinyin, english: question.option_b_english },
      { chinese: question.option_c_chinese, pinyin: question.option_c_pinyin, english: question.option_c_english },
      { chinese: question.option_d_chinese, pinyin: question.option_d_pinyin, english: question.option_d_english }
    ];

    if (options.some(opt => !opt.chinese.trim())) {
      alert('Please fill in all Chinese options');
      return;
    }

    try {
      setSaving(true);

      const questionData = {
        set_id: questionSetId,
        chinese_text: question.chinese_text,
        pinyin_text: question.pinyin_text,
        english_text: question.english_text,
        option_a_chinese: question.option_a_chinese,
        option_a_pinyin: question.option_a_pinyin,
        option_a_english: question.option_a_english,
        option_b_chinese: question.option_b_chinese,
        option_b_pinyin: question.option_b_pinyin,
        option_b_english: question.option_b_english,
        option_c_chinese: question.option_c_chinese,
        option_c_pinyin: question.option_c_pinyin,
        option_c_english: question.option_c_english,
        option_d_chinese: question.option_d_chinese,
        option_d_pinyin: question.option_d_pinyin,
        option_d_english: question.option_d_english,
        correct_answer: question.correct_answer,
        explanation_chinese: question.explanation_chinese,
        explanation_pinyin: question.explanation_pinyin,
        explanation_english: question.explanation_english,
        difficulty: question.difficulty,
        category: question.category,
        image_url: question.image_url
      };

      if (existingQuestion?.id) {
        const { error } = await supabase
          .from('questions')
          .update(questionData)
          .eq('id', existingQuestion.id);

        if (error) throw error;
      } else {
        const { data: maxNumber } = await supabase
          .from('questions')
          .select('question_number')
          .eq('set_id', questionSetId)
          .order('question_number', { ascending: false })
          .limit(1);

        const nextNumber = maxNumber && maxNumber.length > 0 ? maxNumber[0].question_number + 1 : 1;

        const { error } = await supabase
          .from('questions')
          .insert([{
            ...questionData,
            question_number: nextNumber
          }]);

        if (error) throw error;
      }

      onSave();
    } catch (error) {
      console.error('Error saving question:', error);
      alert('Failed to save question');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('Image must be less than 2MB');
      return;
    }

    try {
      setUploadingImage(true);

      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `question-images/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('question-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('question-images')
        .getPublicUrl(filePath);

      setQuestion({ ...question, image_url: publicUrl });
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };


  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-blue-500">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-semibold text-white flex items-center gap-2">
          <FileEdit className="w-6 h-6" />
          {existingQuestion ? 'Edit Question' : 'Create New Question'}
        </h3>
      </div>

      <div className="space-y-6">
        <div className="bg-gray-750 p-4 rounded-lg border border-gray-600">
          <label className="block text-sm font-medium text-blue-400 mb-3">Question Text (Trilingual)</label>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">中文 (Mandarin Chinese)</label>
              <textarea
                value={question.chinese_text}
                onChange={(e) => setQuestion({ ...question, chinese_text: e.target.value })}
                rows={3}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                placeholder="请输入中文题目..."
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">拼音 (Pinyin)</label>
              <textarea
                value={question.pinyin_text}
                onChange={(e) => setQuestion({ ...question, pinyin_text: e.target.value })}
                rows={3}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                placeholder="Qǐng shūrù pīnyīn..."
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">English</label>
              <textarea
                value={question.english_text}
                onChange={(e) => setQuestion({ ...question, english_text: e.target.value })}
                rows={3}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                placeholder="Enter question in English..."
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Question Image (Optional)</label>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg cursor-pointer transition-colors">
              <ImageIcon className="w-4 h-4" />
              {uploadingImage ? 'Uploading...' : 'Upload Image'}
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                disabled={uploadingImage}
              />
            </label>
            {question.image_url && (
              <div className="flex items-center gap-2">
                <img src={question.image_url} alt="Question" className="h-16 rounded border border-gray-600" />
                <button
                  onClick={() => setQuestion({ ...question, image_url: '' })}
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="bg-gray-750 p-4 rounded-lg border border-gray-600">
          <label className="block text-sm font-medium text-blue-400 mb-3">Answer Options (Trilingual)</label>
          <div className="space-y-4">
            {['A', 'B', 'C', 'D'].map((letter) => (
              <div key={letter} className="border border-gray-600 rounded-lg p-3 bg-gray-700">
                <div className="flex items-center gap-3 mb-2">
                  <input
                    type="radio"
                    name="correct_answer"
                    checked={question.correct_answer === letter}
                    onChange={() => setQuestion({ ...question, correct_answer: letter })}
                    className="w-5 h-5 text-blue-600"
                  />
                  <span className="font-bold text-white">Option {letter}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 ml-8">
                  <input
                    type="text"
                    value={question[`option_${letter.toLowerCase()}_chinese` as keyof Question] as string}
                    onChange={(e) => setQuestion({ ...question, [`option_${letter.toLowerCase()}_chinese`]: e.target.value })}
                    className="bg-gray-600 text-white rounded px-3 py-2 text-sm border border-gray-500 focus:border-blue-500 focus:outline-none"
                    placeholder="中文"
                  />
                  <input
                    type="text"
                    value={question[`option_${letter.toLowerCase()}_pinyin` as keyof Question] as string}
                    onChange={(e) => setQuestion({ ...question, [`option_${letter.toLowerCase()}_pinyin`]: e.target.value })}
                    className="bg-gray-600 text-white rounded px-3 py-2 text-sm border border-gray-500 focus:border-blue-500 focus:outline-none"
                    placeholder="Pinyin"
                  />
                  <input
                    type="text"
                    value={question[`option_${letter.toLowerCase()}_english` as keyof Question] as string}
                    onChange={(e) => setQuestion({ ...question, [`option_${letter.toLowerCase()}_english`]: e.target.value })}
                    className="bg-gray-600 text-white rounded px-3 py-2 text-sm border border-gray-500 focus:border-blue-500 focus:outline-none"
                    placeholder="English"
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-2">Select the radio button for the correct answer</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Difficulty</label>
            <select
              value={question.difficulty}
              onChange={(e) => setQuestion({ ...question, difficulty: e.target.value })}
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>

        <div className="bg-gray-750 p-4 rounded-lg border border-gray-600">
          <label className="block text-sm font-medium text-blue-400 mb-3">Explanation (Optional - Trilingual)</label>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">中文解释</label>
              <textarea
                value={question.explanation_chinese}
                onChange={(e) => setQuestion({ ...question, explanation_chinese: e.target.value })}
                rows={2}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                placeholder="解释为什么这是正确答案..."
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">拼音解释</label>
              <textarea
                value={question.explanation_pinyin}
                onChange={(e) => setQuestion({ ...question, explanation_pinyin: e.target.value })}
                rows={2}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                placeholder="Jiěshì wèishéme zhè shì zhèngquè dá'àn..."
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">English Explanation</label>
              <textarea
                value={question.explanation_english}
                onChange={(e) => setQuestion({ ...question, explanation_english: e.target.value })}
                rows={2}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                placeholder="Explain why this is the correct answer..."
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t border-gray-700">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Question'}
          </button>
          <button
            onClick={onCancel}
            className="flex items-center gap-2 bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <X className="w-4 h-4" />
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
