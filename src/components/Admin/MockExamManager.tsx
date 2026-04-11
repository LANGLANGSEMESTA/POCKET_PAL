import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Plus, X, Users, Calendar, Clock, Trophy, Trash2, Edit2, Check } from 'lucide-react';

interface MockExamEvent {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  language_mode: string;
  starts_at: string;
  ends_at: string;
  max_participants: number;
  is_active: boolean;
  created_at: string;
  participant_count?: number;
}

const SUBJECTS = ['Mathematics', 'Chemistry', 'Physics'];
const LANGUAGES = ['CN', 'EN'];

export function MockExamManager() {
  const [events, setEvents] = useState<MockExamEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: 'Mathematics',
    language_mode: 'CN',
    starts_at: '',
    ends_at: '',
    max_participants: 50,
    is_active: true,
  });

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('mock_exam_events')
      .select('*')
      .order('starts_at', { ascending: false });

    if (data) {
      // Hitung peserta per event
      const eventsWithCount = await Promise.all(data.map(async (event) => {
        const { count } = await supabase
          .from('mock_exam_registrations')
          .select('*', { count: 'exact', head: true })
          .eq('event_id', event.id);
        return { ...event, participant_count: count || 0 };
      }));
      setEvents(eventsWithCount);
    }
    setLoading(false);
  };

  const resetForm = () => {
    setForm({
      title: '',
      description: '',
      subject: 'Mathematics',
      language_mode: 'CN',
      starts_at: '',
      ends_at: '',
      max_participants: 50,
      is_active: true,
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (event: MockExamEvent) => {
    setForm({
      title: event.title,
      description: event.description || '',
      subject: event.subject,
      language_mode: event.language_mode,
      starts_at: event.starts_at.slice(0, 16),
      ends_at: event.ends_at.slice(0, 16),
      max_participants: event.max_participants,
      is_active: event.is_active,
    });
    setEditingId(event.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async () => {
    if (!form.title || !form.starts_at || !form.ends_at) {
      alert('Judul, waktu mulai, dan waktu selesai wajib diisi.');
      return;
    }
    if (new Date(form.ends_at) <= new Date(form.starts_at)) {
      alert('Waktu selesai harus setelah waktu mulai.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description || null,
        subject: form.subject,
        language_mode: form.language_mode,
        starts_at: new Date(form.starts_at).toISOString(),
        ends_at: new Date(form.ends_at).toISOString(),
        max_participants: form.max_participants,
        is_active: form.is_active,
      };

      if (editingId) {
        await supabase.from('mock_exam_events').update(payload).eq('id', editingId);
        setSuccessMsg('Event berhasil diupdate!');
      } else {
        await supabase.from('mock_exam_events').insert(payload);
        setSuccessMsg('Event berhasil dibuat!');
      }

      resetForm();
      loadEvents();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      alert('Gagal menyimpan event.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus event ini? Semua registrasi peserta akan ikut terhapus.')) return;
    await supabase.from('mock_exam_events').delete().eq('id', id);
    loadEvents();
  };

  const handleToggleActive = async (id: string, current: boolean) => {
    await supabase.from('mock_exam_events').update({ is_active: !current }).eq('id', id);
    loadEvents();
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const getStatus = (event: MockExamEvent) => {
    const now = new Date();
    const start = new Date(event.starts_at);
    const end = new Date(event.ends_at);
    if (!event.is_active) return { label: 'Nonaktif', color: 'bg-gray-100 text-gray-600' };
    if (now < start) return { label: 'Akan Datang', color: 'bg-blue-100 text-blue-700' };
    if (now >= start && now <= end) return { label: 'Sedang Berlangsung', color: 'bg-green-100 text-green-700' };
    return { label: 'Selesai', color: 'bg-gray-100 text-gray-500' };
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#212121]">Live Mock Exam</h2>
          <p className="text-sm text-gray-500 mt-1">Kelola gelombang ujian terjadwal</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F] transition-all"
        >
          <Plus className="w-4 h-4" /> Buat Event
        </button>
      </div>

      {/* Success message */}
      {successMsg && (
        <div className="flex items-center gap-2 px-4 py-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm">
          <Check className="w-4 h-4" /> {successMsg}
        </div>
      )}

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-lg text-[#212121]">
              {editingId ? 'Edit Event' : 'Buat Event Baru'}
            </h3>
            <button onClick={resetForm}><X className="w-5 h-5 text-gray-400" /></button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Judul */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Judul Event *</label>
              <input
                type="text"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="contoh: CSCA Mock Exam — Gelombang 1"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#C62828]"
              />
            </div>

            {/* Deskripsi */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi</label>
              <textarea
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Deskripsi singkat event..."
                rows={2}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#C62828] resize-none"
              />
            </div>

            {/* Subject */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject *</label>
              <select
                value={form.subject}
                onChange={e => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#C62828]"
              >
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Bahasa */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bahasa *</label>
              <select
                value={form.language_mode}
                onChange={e => setForm({ ...form, language_mode: e.target.value })}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#C62828]"
              >
                {LANGUAGES.map(l => <option key={l} value={l}>{l === 'CN' ? '🇨🇳 Mandarin (CN)' : '🌍 English (EN)'}</option>)}
              </select>
            </div>

            {/* Waktu mulai */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Waktu Mulai *</label>
              <input
                type="datetime-local"
                value={form.starts_at}
                onChange={e => setForm({ ...form, starts_at: e.target.value })}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#C62828]"
              />
            </div>

            {/* Waktu selesai */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Waktu Selesai *</label>
              <input
                type="datetime-local"
                value={form.ends_at}
                onChange={e => setForm({ ...form, ends_at: e.target.value })}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#C62828]"
              />
            </div>

            {/* Max peserta */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Maksimal Peserta *</label>
              <input
                type="number"
                min={1}
                max={150}
                value={form.max_participants}
                onChange={e => setForm({ ...form, max_participants: parseInt(e.target.value) || 50 })}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#C62828]"
              />
              <p className="text-xs text-gray-400 mt-1">Rekomendasi: maks 150 untuk Free plan Supabase</p>
            </div>

            {/* Status aktif */}
            <div className="flex items-center gap-3 pt-6">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={e => setForm({ ...form, is_active: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-[#C62828] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
              </label>
              <span className="text-sm font-medium text-gray-700">Event aktif (terlihat publik)</span>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={resetForm} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-semibold">
              Batal
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 py-2.5 bg-[#C62828] text-white rounded-xl text-sm font-semibold hover:bg-[#A61F1F] disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : editingId ? 'Update Event' : 'Buat Event'}
            </button>
          </div>
        </div>
      )}

      {/* Event list */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Memuat event...</div>
      ) : events.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
          <Trophy className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Belum ada event</p>
          <p className="text-gray-400 text-sm mt-1">Klik "Buat Event" untuk membuat gelombang pertama</p>
        </div>
      ) : (
        <div className="space-y-4">
          {events.map(event => {
            const status = getStatus(event);
            const slotPct = Math.min(100, Math.round(((event.participant_count || 0) / event.max_participants) * 100));
            const isFull = (event.participant_count || 0) >= event.max_participants;
            return (
              <div key={event.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-bold text-[#212121]">{event.title}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${status.color}`}>
                        {status.label}
                      </span>
                      {isFull && <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">Kuota Penuh</span>}
                    </div>
                    {event.description && <p className="text-sm text-gray-500">{event.description}</p>}
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button onClick={() => handleEdit(event)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                      <Edit2 className="w-4 h-4 text-gray-500" />
                    </button>
                    <button onClick={() => handleDelete(event.id)} className="p-2 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </button>
                  </div>
                </div>

                {/* Info grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Subject</p>
                    <p className="text-sm font-semibold text-[#212121]">{event.subject}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Bahasa</p>
                    <p className="text-sm font-semibold text-[#212121]">{event.language_mode === 'CN' ? '🇨🇳 Mandarin' : '🌍 English'}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Mulai</p>
                    <p className="text-sm font-semibold text-[#212121]">{formatDate(event.starts_at)}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Selesai</p>
                    <p className="text-sm font-semibold text-[#212121]">{formatDate(event.ends_at)}</p>
                  </div>
                </div>

                {/* Slot progress */}
                <div className="mb-3">
                  <div className="flex justify-between items-center mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-gray-400" />
                      <span className="text-xs text-gray-500 font-medium">Slot peserta</span>
                    </div>
                    <span className={`text-xs font-bold ${isFull ? 'text-red-600' : 'text-gray-600'}`}>
                      {event.participant_count}/{event.max_participants} terisi
                    </span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${isFull ? 'bg-red-500' : slotPct >= 80 ? 'bg-orange-400' : 'bg-[#C62828]'}`}
                      style={{ width: `${slotPct}%` }}
                    />
                  </div>
                </div>

                {/* Toggle aktif */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <span className="text-xs text-gray-400">
                    Dibuat {formatDate(event.created_at)}
                  </span>
                  <button
                    onClick={() => handleToggleActive(event.id, event.is_active)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${event.is_active ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                  >
                    {event.is_active ? 'Aktif' : 'Nonaktif'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
