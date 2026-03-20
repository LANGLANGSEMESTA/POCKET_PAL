import { Shield, Lock, Eye, UserCheck } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a365d] via-[#2d4a7c] to-[#1a365d] py-12 px-4">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-2xl p-8 md:p-12">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="w-10 h-10 text-[#d4af37]" />
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Privacy Policy</h1>
        </div>

        <p className="text-sm text-gray-600 mb-8">Terakhir diperbarui: Maret 2026</p>

        <div className="prose prose-lg max-w-none space-y-8">
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Lock className="w-6 h-6 text-blue-600" />
              <h2 className="text-2xl font-bold text-gray-900 m-0">Komitmen Kami</h2>
            </div>
            <p className="text-gray-700">
              CSCA Gateway berkomitmen penuh untuk melindungi privasi dan keamanan data pribadi Anda.
              Kebijakan privasi ini menjelaskan bagaimana kami mengumpulkan, menggunakan, dan melindungi informasi Anda.
            </p>
          </section>

          <section>
            <div className="flex items-center gap-2 mb-4">
              <Eye className="w-6 h-6 text-blue-600" />
              <h2 className="text-2xl font-bold text-gray-900 m-0">Informasi yang Kami Kumpulkan</h2>
            </div>
            <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded">
              <h3 className="font-semibold text-gray-900 mb-2">Data Personal:</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-700">
                <li>Nama lengkap</li>
                <li>Email address</li>
                <li>Nomor WhatsApp (opsional, untuk komunikasi)</li>
              </ul>
            </div>
            <div className="bg-green-50 border-l-4 border-green-600 p-4 rounded mt-4">
              <h3 className="font-semibold text-gray-900 mb-2">Data Akademik:</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-700">
                <li>Hasil ujian dan skor</li>
                <li>Progress belajar</li>
                <li>Statistik latihan</li>
                <li>Waktu pengerjaan soal</li>
              </ul>
            </div>
            <div className="bg-purple-50 border-l-4 border-purple-600 p-4 rounded mt-4">
              <h3 className="font-semibold text-gray-900 mb-2">Data Teknis:</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-700">
                <li>Alamat IP</li>
                <li>Jenis browser dan device</li>
                <li>Waktu akses sistem</li>
              </ul>
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2 mb-4">
              <UserCheck className="w-6 h-6 text-blue-600" />
              <h2 className="text-2xl font-bold text-gray-900 m-0">Bagaimana Kami Menggunakan Data Anda</h2>
            </div>
            <div className="space-y-3 text-gray-700">
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                <p><strong>Memberikan Layanan:</strong> Menyediakan akses ujian, tracking progress, dan analytics personal</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                <p><strong>Meningkatkan Platform:</strong> Analisis aggregat untuk improve user experience (tanpa identitas personal)</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                <p><strong>Komunikasi:</strong> Mengirim update penting, notifikasi exam, dan customer support</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                <p><strong>Keamanan:</strong> Mencegah fraud, spam, dan penyalahgunaan platform</p>
              </div>
            </div>
          </section>

          <section className="bg-yellow-50 border-2 border-yellow-400 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">🔒 Jaminan Keamanan Data</h2>
            <div className="space-y-2 text-gray-800">
              <p className="font-semibold">KAMI TIDAK AKAN PERNAH:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li className="font-medium">Menjual data pribadi Anda ke pihak ketiga</li>
                <li className="font-medium">Membagikan skor atau identitas siswa tanpa izin</li>
                <li className="font-medium">Menggunakan data untuk tujuan komersial di luar layanan kami</li>
                <li className="font-medium">Memberikan akses data ke institusi tanpa consent Anda</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Perlindungan Data</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">🔐 Enkripsi</h3>
                <p className="text-gray-700 text-sm">Data di-encrypt saat transit (SSL/TLS) dan at rest</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">🛡️ Secure Storage</h3>
                <p className="text-gray-700 text-sm">Hosted di Supabase dengan enterprise-grade security</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">👤 Access Control</h3>
                <p className="text-gray-700 text-sm">Hanya Anda dan admin yang authorized yang bisa akses data Anda</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">🔄 Regular Backups</h3>
                <p className="text-gray-700 text-sm">Data di-backup secara teratur untuk prevent data loss</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Hak Anda</h2>
            <div className="space-y-3 text-gray-700">
              <p>Sebagai pengguna, Anda memiliki hak untuk:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Akses Data:</strong> Minta copy data pribadi Anda kapan saja</li>
                <li><strong>Update Data:</strong> Ubah informasi personal di settings</li>
                <li><strong>Hapus Akun:</strong> Request penghapusan akun dan semua data terkait</li>
                <li><strong>Opt-out Marketing:</strong> Tolak komunikasi promotional (service updates tetap dikirim)</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Cookies & Tracking</h2>
            <p className="text-gray-700">
              Kami menggunakan cookies untuk menjaga session login Anda dan improve user experience.
              Cookies yang kami gunakan:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4 mt-3 text-gray-700">
              <li><strong>Essential Cookies:</strong> Required untuk login dan security</li>
              <li><strong>Analytics:</strong> Anonymous usage statistics untuk improve platform</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Data Retention</h2>
            <p className="text-gray-700">
              Kami menyimpan data Anda selama akun Anda aktif. Jika Anda request penghapusan akun,
              data akan dihapus dalam 30 hari (kecuali data yang required untuk compliance hukum).
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Perubahan Kebijakan</h2>
            <p className="text-gray-700">
              Kami dapat update kebijakan ini dari waktu ke waktu. Perubahan signifikan akan
              diberitahukan via email. Tanggal "Terakhir diperbarui" di atas menunjukkan versi terbaru.
            </p>
          </section>

          <section className="bg-blue-50 border-2 border-blue-600 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">📧 Pertanyaan tentang Privacy?</h2>
            <p className="text-gray-700 mb-4">
              Jika Anda punya pertanyaan atau concern tentang privacy policy ini, hubungi kami:
            </p>
            <div className="space-y-2 text-gray-800">
              <p><strong>Email:</strong> hello@cscagateway.com</p>
              <p><strong>WhatsApp:</strong> +62 811-8555-415</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
