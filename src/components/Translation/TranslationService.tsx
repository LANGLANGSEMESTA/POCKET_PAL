// src/components/Translation/TranslationService.tsx
import { useState, useRef, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Upload, FileText, X, ChevronRight, ArrowLeft, CheckCircle, Loader2, Globe, AlertCircle } from 'lucide-react';

interface TranslationServiceProps {
  onBack: () => void;
}

const DOCUMENT_TYPES = [
  { key: 'IJAZAH', label: 'Ijazah SMA/SMK', labelEn: 'High School Diploma', icon: '🎓' },
  { key: 'TRANSKRIP', label: 'Transkrip Nilai', labelEn: 'Academic Transcript', icon: '📊' },
  { key: 'RAPORT', label: 'Rapor', labelEn: 'Report Card', icon: '📋' },
  { key: 'AKTE', label: 'Akte Kelahiran', labelEn: 'Birth Certificate', icon: '📄' },
  { key: 'SURAT_REKOMENDASI', label: 'Surat Rekomendasi', labelEn: 'Recommendation Letter', icon: '✉️' },
  { key: 'SURAT_SEHAT', label: 'Surat Keterangan Sehat', labelEn: 'Health Certificate', icon: '🏥' },
  { key: 'SKCK', label: 'SKCK', labelEn: 'Police Clearance', icon: '👮' },
  { key: 'SERTIFIKAT', label: 'Sertifikat Prestasi', labelEn: 'Achievement Certificate', icon: '🏆' },
  { key: 'LAINNYA', label: 'Dokumen Lainnya', labelEn: 'Other Document', icon: '📁' },
];

const PRICE_PER_PAGE = 150000;

interface UploadedDoc {
  id: string;
  file: File;
  docType: string;
  pageCount: number;
  price: number;
  uploading: boolean;
  uploaded: boolean;
  storagePath: string;
  error: string | null;
}

type Step = 'language' | 'upload' | 'review' | 'payment' | 'success';

export function TranslationService({ onBack }: TranslationServiceProps) {
  const { user } = useAuth();
  const [step, setStep] = useState<Step>('language');
  const [targetLang, setTargetLang] = useState<'CN' | 'EN' | null>(null);
  const [docs, setDocs] = useState<UploadedDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedDocType, setSelectedDocType] = useState<string>('IJAZAH');

  const countPdfPages = async (file: File): Promise<number> => {
    try {
      // Dynamic import PDF.js
      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      return pdf.numPages;
    } catch {
      return 1; // fallback 1 page if error
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    for (const file of files) {
      const docId = crypto.randomUUID();
      const newDoc: UploadedDoc = {
        id: docId,
        file,
        docType: selectedDocType,
        pageCount: 1,
        price: PRICE_PER_PAGE,
        uploading: true,
        uploaded: false,
        storagePath: '',
        error: null,
      };

      setDocs(prev => [...prev, newDoc]);

      try {
        // Count pages
        let pageCount = 1;
        if (file.type === 'application/pdf') {
          pageCount = await countPdfPages(file);
        }

        // Generate storage path: userId/orderId-docType-timestamp.ext
        const ext = file.name.split('.').pop();
        const timestamp = Date.now();
        const userEmail = user?.email || 'unknown';
        const renamedFilename = `${userEmail}_${selectedDocType}_${timestamp}.${ext}`;
        const storagePath = `${user?.id}/${renamedFilename}`;

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('translations')
          .upload(storagePath, file, { upsert: false });

        if (uploadError) throw uploadError;

        setDocs(prev => prev.map(d => d.id === docId ? {
          ...d,
          pageCount,
          price: pageCount * PRICE_PER_PAGE,
          uploading: false,
          uploaded: true,
          storagePath,
        } : d));

      } catch (err: any) {
        setDocs(prev => prev.map(d => d.id === docId ? {
          ...d,
          uploading: false,
          error: err.message || 'Upload gagal',
        } : d));
      }
    }

    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeDoc = async (docId: string) => {
    const doc = docs.find(d => d.id === docId);
    if (doc?.storagePath) {
      await supabase.storage.from('translations').remove([doc.storagePath]);
    }
    setDocs(prev => prev.filter(d => d.id !== docId));
  };

  const totalPages = docs.filter(d => d.uploaded).reduce((sum, d) => sum + d.pageCount, 0);
  const totalPrice = totalPages * PRICE_PER_PAGE;

  const handleCheckout = async () => {
    if (!user || docs.filter(d => d.uploaded).length === 0) return;
    setLoading(true);

    try {
      // Create order in DB
      const { data: order, error: orderError } = await supabase
        .from('translation_orders')
        .insert({
          user_id: user.id,
          user_email: user.email,
          user_name: user.user_metadata?.full_name || user.email,
          target_language: targetLang,
          total_pages: totalPages,
          total_price_idr: totalPrice,
          price_per_page: PRICE_PER_PAGE,
          status: 'pending_payment',
          documents: docs.filter(d => d.uploaded).map(d => ({
            type: d.docType,
            filename: d.file.name,
            pages: d.pageCount,
            price: d.price,
            path: d.storagePath,
          })),
        })
        .select('id')
        .single();

      if (orderError) throw orderError;

      // Insert documents
      const docRows = docs.filter(d => d.uploaded).map(d => ({
        order_id: order.id,
        user_email: user.email || '',
        document_type: d.docType,
        original_filename: d.file.name,
        storage_path: d.storagePath,
        renamed_filename: d.storagePath.split('/').pop() || d.file.name,
        page_count: d.pageCount,
        price_idr: d.price,
      }));

      await supabase.from('translation_documents').insert(docRows);

      // Midtrans payment
      const { data: snap } = await supabase.functions.invoke('create-payment', {
        body: {
          order_id: `TRANS-${order.id}`,
          amount: totalPrice,
          customer_name: user.user_metadata?.full_name || 'User',
          customer_email: user.email,
          item_details: [{
            id: 'translation',
            price: totalPrice,
            quantity: 1,
            name: `Terjemahan Dokumen → ${targetLang} (${totalPages} halaman)`,
          }],
        },
      });

      setOrderId(order.id);

      if (snap?.token) {
        // @ts-ignore
        window.snap.pay(snap.token, {
          onSuccess: async () => {
            await supabase.from('translation_orders').update({
              status: 'paid',
              payment_id: snap.token,
            }).eq('id', order.id);

            // Send email notification
            await supabase.functions.invoke('send-translation-notification', {
              body: {
                order_id: order.id,
                user_email: user.email,
                user_name: user.user_metadata?.full_name || user.email,
                target_language: targetLang,
                total_pages: totalPages,
                total_price: totalPrice,
                documents: docs.filter(d => d.uploaded).map(d => ({
                  type: d.docType,
                  pages: d.pageCount,
                  filename: d.storagePath.split('/').pop(),
                })),
              },
            });

            setStep('success');
          },
          onPending: () => setStep('success'),
          onError: () => alert('Pembayaran gagal. Silakan coba lagi.'),
          onClose: () => {},
        });
      }

    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // ── STEP: SUCCESS ──
  if (step === 'success') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-xl text-center">
          <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Pembayaran Berhasil!</h2>
          <p className="text-gray-500 mb-4">Dokumen Anda sedang kami proses. Tim kami akan menghubungi Anda jika ada pertanyaan.</p>
          <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Target bahasa</span><span className="font-bold">{targetLang === 'CN' ? '🇨🇳 Mandarin' : '🌍 English'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Total halaman</span><span className="font-bold">{totalPages} hal</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Total bayar</span><span className="font-bold text-[#C62828]">Rp {totalPrice.toLocaleString('id-ID')}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Estimasi</span><span className="font-bold">3-5 hari kerja</span></div>
          </div>
          <p className="text-xs text-gray-400 mb-6">Notifikasi akan dikirim ke {user?.email} saat dokumen selesai.</p>
          <button onClick={onBack} className="w-full py-3 bg-[#C62828] text-white rounded-xl font-bold hover:bg-[#A61F1F] transition-all">
            Kembali ke Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-4">
          <button onClick={step === 'language' ? onBack : () => setStep(step === 'upload' ? 'language' : step === 'review' ? 'upload' : 'review')} className="text-gray-500 hover:text-gray-800">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-bold text-lg text-gray-900">Jasa Terjemahan Dokumen Tersumpah</h1>
            <p className="text-xs text-gray-500">Rp {PRICE_PER_PAGE.toLocaleString('id-ID')} / halaman · Hasil PDF · 3-5 hari kerja</p>
          </div>
        </div>
        {/* Progress */}
        <div className="max-w-3xl mx-auto px-4 pb-3">
          <div className="flex items-center gap-2">
            {(['language','upload','review'] as Step[]).map((s, i) => (
              <div key={s} className="flex items-center gap-2 flex-1">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${step === s ? 'bg-[#C62828] text-white' : ['language','upload','review'].indexOf(step) > i ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'}`}>{i+1}</div>
                {i < 2 && <div className={`flex-1 h-1 rounded ${['language','upload','review'].indexOf(step) > i ? 'bg-green-500' : 'bg-gray-200'}`} />}
              </div>
            ))}
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Bahasa</span><span>Upload</span><span>Checkout</span>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">

        {/* STEP 1: LANGUAGE */}
        {step === 'language' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Terjemahkan ke bahasa apa?</h2>
            <p className="text-gray-500 mb-8">Pilih bahasa target untuk dokumen Anda</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                { lang: 'CN' as const, label: 'Mandarin (中文)', desc: 'Untuk daftar kuliah di China — Tsinghua, Peking, Fudan, dll', flag: '🇨🇳' },
                { lang: 'EN' as const, label: 'English', desc: 'Untuk daftar kuliah di Taiwan atau program berbahasa Inggris', flag: '🌍' },
              ].map(opt => (
                <button key={opt.lang} onClick={() => { setTargetLang(opt.lang); setStep('upload'); }}
                  className="p-8 bg-white rounded-2xl border-2 border-gray-200 hover:border-[#C62828] hover:shadow-lg transition-all text-left">
                  <div className="text-5xl mb-4">{opt.flag}</div>
                  <div className="font-bold text-xl text-gray-900 mb-2">{opt.label}</div>
                  <div className="text-sm text-gray-500">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: UPLOAD */}
        {step === 'upload' && (
          <div>
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Upload Dokumen</h2>
              <span className="px-3 py-1 bg-[#C62828]/10 text-[#C62828] rounded-full text-sm font-bold">→ {targetLang === 'CN' ? '🇨🇳 Mandarin' : '🌍 English'}</span>
            </div>

            {/* Doc type selector */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-5">
              <p className="text-sm font-semibold text-gray-700 mb-3">1. Pilih jenis dokumen</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {DOCUMENT_TYPES.map(dt => (
                  <button key={dt.key} onClick={() => setSelectedDocType(dt.key)}
                    className={`p-3 rounded-xl border-2 text-left transition-all ${selectedDocType === dt.key ? 'border-[#C62828] bg-[#C62828]/5' : 'border-gray-100 hover:border-gray-300'}`}>
                    <div className="text-lg mb-1">{dt.icon}</div>
                    <div className="text-xs font-semibold text-gray-800">{dt.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Upload area */}
            <div className="bg-white rounded-2xl border-2 border-dashed border-gray-300 hover:border-[#C62828] transition-all p-8 text-center mb-5 cursor-pointer"
              onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
              <p className="font-semibold text-gray-700 mb-1">Klik untuk upload {DOCUMENT_TYPES.find(d=>d.key===selectedDocType)?.label}</p>
              <p className="text-xs text-gray-400">PDF, JPG, PNG · Max 10MB per file · Upload 1 file = 1 dokumen</p>
              <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple className="hidden" onChange={handleFileSelect} />
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-5 flex gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700">Upload <strong>1 file per dokumen</strong>. Jangan gabungkan beberapa dokumen menjadi 1 file. Sistem otomatis menghitung jumlah halaman PDF.</p>
            </div>

            {/* Uploaded docs list */}
            {docs.length > 0 && (
              <div className="space-y-3 mb-6">
                {docs.map(doc => (
                  <div key={doc.id} className={`bg-white rounded-xl border-2 p-4 flex items-center gap-4 ${doc.error ? 'border-red-300' : doc.uploaded ? 'border-green-300' : 'border-gray-200'}`}>
                    <div className="text-2xl">{DOCUMENT_TYPES.find(d=>d.key===doc.docType)?.icon || '📄'}</div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm text-gray-900 truncate">{doc.file.name}</div>
                      <div className="text-xs text-gray-500">{DOCUMENT_TYPES.find(d=>d.key===doc.docType)?.label}</div>
                      {doc.uploading && <div className="text-xs text-blue-500 flex items-center gap-1 mt-1"><Loader2 className="w-3 h-3 animate-spin"/>Menghitung halaman & mengupload...</div>}
                      {doc.uploaded && <div className="text-xs text-green-600 mt-1">✅ {doc.pageCount} halaman · Rp {doc.price.toLocaleString('id-ID')}</div>}
                      {doc.error && <div className="text-xs text-red-500 mt-1">❌ {doc.error}</div>}
                    </div>
                    <button onClick={() => removeDoc(doc.id)} className="text-gray-400 hover:text-red-500 flex-shrink-0">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Summary & next */}
            {docs.filter(d=>d.uploaded).length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-500">Total dokumen</span>
                  <span className="font-bold">{docs.filter(d=>d.uploaded).length} file</span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-500">Total halaman</span>
                  <span className="font-bold">{totalPages} halaman</span>
                </div>
                <div className="flex justify-between text-sm mb-4">
                  <span className="text-gray-500">Total biaya</span>
                  <span className="font-black text-[#C62828] text-lg">Rp {totalPrice.toLocaleString('id-ID')}</span>
                </div>
                <button onClick={() => setStep('review')}
                  disabled={docs.some(d=>d.uploading)}
                  className="w-full py-3 bg-[#C62828] text-white rounded-xl font-bold hover:bg-[#A61F1F] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                  Lanjut ke Review <ChevronRight className="w-4 h-4"/>
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: REVIEW & CHECKOUT */}
        {step === 'review' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Review & Pembayaran</h2>

            {/* Order summary */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-5">
              <h3 className="font-bold text-gray-900 mb-4">Ringkasan Order</h3>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-500">Target bahasa</span>
                <span className="font-bold">{targetLang === 'CN' ? '🇨🇳 Mandarin' : '🌍 English'}</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-500">Harga per halaman</span>
                <span className="font-bold">Rp {PRICE_PER_PAGE.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-500">Estimasi selesai</span>
                <span className="font-bold">3-5 hari kerja</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-500">Format hasil</span>
                <span className="font-bold">PDF Digital</span>
              </div>
              <div className="border-t border-gray-100 mt-3 pt-3 space-y-2">
                {docs.filter(d=>d.uploaded).map(doc => (
                  <div key={doc.id} className="flex justify-between text-sm">
                    <span className="text-gray-600">{DOCUMENT_TYPES.find(d=>d.key===doc.docType)?.icon} {DOCUMENT_TYPES.find(d=>d.key===doc.docType)?.label} ({doc.pageCount} hal)</span>
                    <span className="font-semibold">Rp {doc.price.toLocaleString('id-ID')}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-200 mt-3 pt-3 flex justify-between">
                <span className="font-bold text-gray-900">Total</span>
                <span className="font-black text-xl text-[#C62828]">Rp {totalPrice.toLocaleString('id-ID')}</span>
              </div>
            </div>

            {/* Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 space-y-2 text-sm text-blue-800">
              <p>✅ Dokumen Anda diproses oleh penerjemah tersumpah bersertifikat</p>
              <p>✅ Hasil dikirim ke email {user?.email}</p>
              <p>✅ Berlaku untuk keperluan akademik dan imigrasi</p>
              <p>✅ Hanya halaman yang sudah dibayar yang akan diterjemahkan</p>
            </div>

            <button onClick={handleCheckout} disabled={loading}
              className="w-full py-4 bg-[#C62828] text-white rounded-xl font-bold text-lg hover:bg-[#A61F1F] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
              {loading ? <><Loader2 className="w-5 h-5 animate-spin"/>Memproses...</> : <>Bayar Rp {totalPrice.toLocaleString('id-ID')} <ChevronRight className="w-5 h-5"/></>}
            </button>
            <p className="text-center text-xs text-gray-400 mt-3">Pembayaran aman via Midtrans · GoPay · VA · QRIS · Kartu Kredit</p>
          </div>
        )}
      </div>
    </div>
  );
}
