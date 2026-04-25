const EXAM_SCHEDULES = [
  {
    date: new Date('2026-06-27'),
    registrationOpen: null,
    registrationClose: null,
    label: '27 Juni 2026',
  },
  // Tambah jadwal baru di sini nanti:
  // { date: new Date('2026-09-XX'), registrationOpen: new Date('2026-XX-XX'), registrationClose: new Date('2026-XX-XX'), label: 'XX September 2026' },
];

function getStatus(schedule: typeof EXAM_SCHEDULES[0]) {
  const now = new Date();
  if (schedule.date < now) return 'selesai';
  if (schedule.registrationClose && schedule.registrationClose < now) return 'tutup';
  if (schedule.registrationOpen && schedule.registrationOpen <= now) return 'buka';
  return 'belum';
}

export function ExamSchedule({ compact = false }: { compact?: boolean }) {
  const upcoming = EXAM_SCHEDULES.filter(s => s.date >= new Date());

  if (upcoming.length === 0) return null;

  if (compact) {
    return (
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-4 mb-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-lg">📅</span>
          <h3 className="font-bold text-gray-800 text-sm">Jadwal Ujian Resmi CSCA</h3>
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">Resmi</span>
        </div>
        <p className="text-xs text-gray-400 mb-3">Sumber: csca.cn — bukan jadwal mock test CSCA Gateway</p>
        {upcoming.map((s, i) => {
          const status = getStatus(s);
          return (
            <div key={i} className="flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-700">{s.label}</span>
              <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                status === 'buka' ? 'bg-green-100 text-green-700' :
                status === 'tutup' ? 'bg-red-100 text-red-700' :
                'bg-yellow-100 text-yellow-700'
              }`}>
                {status === 'buka' ? '✅ Pendaftaran Buka' :
                 status === 'tutup' ? '❌ Pendaftaran Tutup' :
                 '⏳ Belum Buka Pendaftaran'}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <section className="py-16 px-4 bg-gradient-to-br from-[#EEF2FF] to-[#F0F4FF]">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
            🏛️ Ujian Resmi CSCA
          </div>
          <h2 className="text-3xl font-bold text-[#212121] mb-2">Jadwal Ujian CSCA 2026</h2>
          <p className="text-gray-500 text-sm">Jadwal ujian resmi dari <strong>csca.cn</strong> — bukan jadwal mock test CSCA Gateway</p>
        </div>
        <div className="flex flex-wrap justify-center gap-6">
          {upcoming.map((s, i) => {
            const status = getStatus(s);
            return (
              <div key={i} className="bg-white rounded-2xl shadow-md border border-blue-100 p-6 w-72 text-center">
                <div className="text-xs text-blue-600 font-semibold mb-2 uppercase tracking-wide">Tanggal Ujian Resmi</div>
                <div className="text-2xl font-bold text-[#212121] mb-3">{s.label}</div>
                {s.registrationOpen && s.registrationClose && (
                  <p className="text-xs text-gray-500 mb-3">
                    Pendaftaran: {s.registrationOpen.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })} – {s.registrationClose.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}
                  </p>
                )}
                <span className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${
                  status === 'buka' ? 'bg-green-100 text-green-700' :
                  status === 'tutup' ? 'bg-red-100 text-red-700' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {status === 'buka' ? '✅ Pendaftaran Buka' :
                   status === 'tutup' ? '❌ Pendaftaran Tutup' :
                   '⏳ Belum Buka Pendaftaran'}
                </span>
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-xs text-gray-400">Persiapkan dirimu dengan</p>
                  <p className="text-xs font-semibold text-[#C62828]">Mock Test CSCA Gateway 🎯</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
