import { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, XCircle, AlertCircle, Loader } from 'lucide-react';
import { QuestionBankParser, type QuestionBankItem, type ParseResult } from '../../lib/questionBankParser';
import { supabase } from '../../lib/supabase';

export default function QuestionBankUploader() {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [parseResults, setParseResults] = useState<ParseResult[]>([]);
  const [masterBatch, setMasterBatch] = useState<QuestionBankItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0 });
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const droppedFiles = Array.from(e.dataTransfer.files).filter(
      file => file.name.endsWith('.txt') || file.name.endsWith('.json')
    );

    if (droppedFiles.length > 0) {
      processFiles(droppedFiles);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      processFiles(selectedFiles);
    }
  };

  const processFiles = async (newFiles: File[]) => {
    setIsProcessing(true);
    setFiles(newFiles);
    setSyncStatus('idle');

    try {
      const { masterBatch: batch, results } = await QuestionBankParser.parseMultipleFiles(newFiles);

      setParseResults(results);
      setMasterBatch(batch);
    } catch (error) {
      console.error('Error processing files:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSyncToCloud = async () => {
    if (masterBatch.length === 0) return;

    setIsSyncing(true);
    setSyncStatus('idle');
    setSyncProgress({ current: 0, total: masterBatch.length });

    try {
      const BATCH_SIZE = 30;
      let successCount = 0;
      const errors: Array<{ index: number; id: string; error: string }> = [];

      for (let i = 0; i < masterBatch.length; i += BATCH_SIZE) {
        const batchItems = masterBatch.slice(i, i + BATCH_SIZE);

        const batch = batchItems.map((item, batchIndex) => {
          const globalIndex = i + batchIndex;

          try {
            const mappedItem = {
              external_id: item.id || `QB-${Date.now()}-${globalIndex}`,
              subject: item.main_category || 'General',
              category: item.main_category || 'General',
              subcategory: item.sub_topic || null,
              main_category: item.main_category || null,
              sub_topic: item.sub_topic || null,
              difficulty: item.difficulty || 'Medium',

              chinese_text: item.question_zh || '',
              pinyin_text: item.question_py || null,
              english_text: item.question_en || null,

              question_zh: item.question_zh || null,
              question_py: item.question_py || null,
              question_en: item.question_en || null,

              option_a_chinese: item.option_a_chinese || null,
              option_b_chinese: item.option_b_chinese || null,
              option_c_chinese: item.option_c_chinese || null,
              option_d_chinese: item.option_d_chinese || null,

              option_a_pinyin: item.option_a_pinyin || null,
              option_b_pinyin: item.option_b_pinyin || null,
              option_c_pinyin: item.option_c_pinyin || null,
              option_d_pinyin: item.option_d_pinyin || null,

              option_a_english: item.option_a_english || typeof item.options === 'object' && item.options?.A ? item.options.A : null,
              option_b_english: item.option_b_english || typeof item.options === 'object' && item.options?.B ? item.options.B : null,
              option_c_english: item.option_c_english || typeof item.options === 'object' && item.options?.C ? item.options.C : null,
              option_d_english: item.option_d_english || typeof item.options === 'object' && item.options?.D ? item.options.D : null,

              correct_answer: item.correct_answer || item.answer || 'A',
              answer: item.answer || item.correct_answer || null,

              explanation_chinese: item.explanation_chinese || null,
              explanation_english: item.explanation_en || item.explanation_english || null,

              image_url: item.image_url || null,
              tags: item.tags || [],

              options: item.options || {},

              difficulty_score: item.difficulty_score || (item.difficulty === 'Easy' ? 3.0 : item.difficulty === 'Medium' ? 5.0 : 7.0),
              times_used: item.times_used || 0,
              avg_correct_rate: item.avg_correct_rate || 0.0,
              is_active: item.is_active !== undefined ? item.is_active : true,

              typography_config: item.typography_config || {}
            };

            console.log(`[Row ${globalIndex + 1}] Mapping item:`, {
              id: mappedItem.external_id,
              subject: mappedItem.subject,
              question: mappedItem.chinese_text.substring(0, 50),
              answer: mappedItem.correct_answer
            });

            return mappedItem;
          } catch (mapError) {
            const errorMsg = mapError instanceof Error ? mapError.message : String(mapError);
            console.error(`[Row ${globalIndex + 1}] Mapping error:`, errorMsg, item);
            errors.push({
              index: globalIndex + 1,
              id: item.id || 'unknown',
              error: `Mapping failed: ${errorMsg}`
            });
            return null;
          }
        }).filter(item => item !== null);

        if (batch.length === 0) {
          console.warn(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: All items failed mapping, skipping insert`);
          continue;
        }

        console.log(`Inserting batch ${Math.floor(i / BATCH_SIZE) + 1}:`, batch.length, 'items');

        const { error, data } = await supabase
          .from('question_bank')
          .upsert(batch, {
            onConflict: 'external_id',
            ignoreDuplicates: false
          })
          .select('external_id');

        if (error) {
          console.error(`[Batch ${Math.floor(i / BATCH_SIZE) + 1}] Database error:`, {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint
          });
          console.log('Full Error Object:', error);

          const dbErrorDetail = `DB Error: ${error.message} | Code: ${error.code} | Details: ${JSON.stringify(error.details)}`;

          errors.push({
            index: i + 1,
            id: `batch-${Math.floor(i / BATCH_SIZE) + 1}`,
            error: dbErrorDetail
          });

          throw error;
        }

        successCount += batch.length;
        setSyncProgress({ current: successCount, total: masterBatch.length });

        console.log(`[Batch ${Math.floor(i / BATCH_SIZE) + 1}] Success:`, data?.length || batch.length, 'rows inserted/updated');
      }

      if (errors.length > 0) {
        console.error('=== SYNC ERRORS SUMMARY ===');
        errors.forEach(err => {
          console.error(`Row ${err.index} (ID: ${err.id}): ${err.error}`);
        });
        setSyncStatus('error');
        alert(`Sync completed with ${errors.length} errors. Check console for details.`);
      } else {
        console.log('=== SYNC SUCCESS ===');
        console.log(`Total questions synced: ${successCount}`);
        setSyncStatus('success');
      }
    } catch (error) {
      console.error('=== FATAL SYNC ERROR ===', error);
      console.log('Full Error Object:', error);

      const errorDetail = error instanceof Error
        ? error.message
        : JSON.stringify(error, null, 2);

      alert(`ERROR DETAIL: ${errorDetail}`);
      setSyncStatus('error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setParseResults([]);
    setMasterBatch([]);
    setSyncStatus('idle');
    setSyncProgress({ current: 0, total: 0 });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const totalSuccess = parseResults.reduce((sum, r) => sum + r.items.length, 0);
  const totalErrors = parseResults.reduce((sum, r) => sum + r.errors.length, 0);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Smart Multi-File Uploader</h3>
        <p className="text-sm text-gray-600 mb-4">
          Upload multiple .txt or .json files containing question arrays. LaTeX formulas are preserved automatically.
        </p>

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            border-2 border-dashed rounded-lg p-12 text-center transition-all
            ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white hover:border-blue-400'}
          `}
        >
          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-700 font-medium mb-2">
            Drag & Drop files here or click to browse
          </p>
          <p className="text-sm text-gray-500 mb-4">
            Supports .txt and .json files
          </p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".txt,.json"
            onChange={handleFileSelect}
            className="hidden"
            id="file-upload"
          />
          <label
            htmlFor="file-upload"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg cursor-pointer hover:bg-blue-700 transition-colors"
          >
            Select Files
          </label>
        </div>
      </div>

      {isProcessing && (
        <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
          <Loader className="w-8 h-8 text-blue-600 mx-auto mb-3 animate-spin" />
          <p className="text-gray-700">Processing files...</p>
        </div>
      )}

      {parseResults.length > 0 && !isProcessing && (
        <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Parse Results</h3>
            <button
              onClick={handleReset}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Clear All
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <FileText className="w-6 h-6 text-blue-600 mb-2" />
              <p className="text-2xl font-bold text-blue-900">{files.length}</p>
              <p className="text-sm text-blue-700">Files Processed</p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <CheckCircle className="w-6 h-6 text-green-600 mb-2" />
              <p className="text-2xl font-bold text-green-900">{totalSuccess}</p>
              <p className="text-sm text-green-700">Questions Parsed</p>
            </div>
            <div className="bg-red-50 rounded-lg p-4">
              <XCircle className="w-6 h-6 text-red-600 mb-2" />
              <p className="text-2xl font-bold text-red-900">{totalErrors}</p>
              <p className="text-sm text-red-700">Errors</p>
            </div>
          </div>

          <div className="space-y-2">
            {parseResults.map((result, idx) => (
              <div
                key={idx}
                className={`
                  border rounded-lg p-4 flex items-start gap-3
                  ${result.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}
                `}
              >
                {result.success ? (
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{result.fileName}</p>
                  {result.success ? (
                    <p className="text-sm text-gray-600">
                      {result.items.length} questions parsed successfully
                    </p>
                  ) : (
                    <div className="text-sm text-red-700">
                      {result.errors.map((err, errIdx) => (
                        <p key={errIdx}>{err}</p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {totalSuccess > 0 && (
            <div className="pt-4 border-t">
              <button
                onClick={handleSyncToCloud}
                disabled={isSyncing}
                className={`
                  w-full py-4 rounded-lg font-semibold flex items-center justify-center gap-2
                  ${isSyncing
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700'
                  }
                `}
              >
                {isSyncing ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Syncing {syncProgress.current} / {syncProgress.total}...
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5" />
                    Sync {totalSuccess} Questions to Cloud
                  </>
                )}
              </button>
            </div>
          )}

          {syncStatus === 'success' && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-green-900">Sync Successful!</p>
                <p className="text-sm text-green-700">
                  {masterBatch.length} questions have been uploaded to the cloud.
                </p>
              </div>
            </div>
          )}

          {syncStatus === 'error' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-red-900">Sync Failed</p>
                <p className="text-sm text-red-700">
                  An error occurred while uploading. Please check the console and try again.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
