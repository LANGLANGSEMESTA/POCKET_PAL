import { CreditCard, CheckCircle, XCircle, Clock } from 'lucide-react';

export default function RefundPolicy() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a365d] via-[#2d4a7c] to-[#1a365d] py-12 px-4">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-2xl p-8 md:p-12">
        <div className="flex items-center gap-3 mb-6">
          <CreditCard className="w-10 h-10 text-[#d4af37]" />
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Refund Policy</h1>
        </div>

        <p className="text-sm text-gray-600 mb-8">Terakhir diperbarui: Maret 2026</p>

        <div className="prose prose-lg max-w-none space-y-8">
          <section className="bg-blue-50 border-2 border-blue-600 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">📱 Tentang Produk Digital</h2>
            <p className="text-gray-700">
              CSCA Gateway menyediakan <strong>produk digital dengan akses instan</strong>. Setelah pembayaran
              berhasil diverifikasi, Anda langsung mendapat akses penuh ke materi yang dibeli. Karena sifat
              digital ini, kebijakan refund kami memiliki kondisi khusus.
            </p>
          </section>

          <section>
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <h2 className="text-2xl font-bold text-gray-900 m-0">Kapan Refund Diberikan?</h2>
            </div>

            <div className="space-y-4">
              <div className="bg-green-50 border-l-4 border-green-600 p-4 rounded">
                <h3 className="font-bold text-green-900 mb-2">✅ 1. Sistem Gagal Memberikan Akses</h3>
                <p className="text-gray-700">
                  Jika pembayaran Anda sudah berhasil diverifikasi (approved oleh admin) TETAPI sistem
                  gagal memberikan akses ke paket yang dibeli, Anda berhak untuk <strong>full refund 100%</strong>.
                </p>
                <p className="text-sm text-gray-600 mt-2">
                  Contoh: Pembayaran approved, tapi button "Start Test" tidak muncul atau soal tidak bisa diakses.
                </p>
              </div>

              <div className="bg-green-50 border-l-4 border-green-600 p-4 rounded">
                <h3 className="font-bold text-green-900 mb-2">✅ 2. Double Payment</h3>
                <p className="text-gray-700">
                  Jika terjadi kesalahan teknis yang menyebabkan Anda membayar 2x untuk paket yang sama,
                  pembayaran duplikat akan di-refund penuh.
                </p>
              </div>

              <div className="bg-green-50 border-l-4 border-green-600 p-4 rounded">
                <h3 className="font-bold text-green-900 mb-2">✅ 3. Technical Issue yang Mencegah Penggunaan</h3>
                <p className="text-gray-700">
                  Jika ada bug atau technical issue BERAT yang membuat Anda sama sekali tidak bisa
                  menggunakan layanan selama lebih dari 7 hari berturut-turut (dan kami tidak bisa fix),
                  refund akan diberikan secara prorated.
                </p>
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2 mb-4">
              <XCircle className="w-6 h-6 text-red-600" />
              <h2 className="text-2xl font-bold text-gray-900 m-0">Kapan Refund TIDAK Diberikan?</h2>
            </div>

            <div className="space-y-4">
              <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded">
                <h3 className="font-bold text-red-900 mb-2">❌ 1. Setelah Mengakses Materi</h3>
                <p className="text-gray-700">
                  Jika Anda sudah mengakses dan menggunakan paket soal (mulai mengerjakan ujian),
                  refund tidak dapat diberikan. Ini karena Anda sudah "mengonsumsi" produk digital.
                </p>
                <p className="text-sm text-gray-600 mt-2">
                  Analogi: Seperti membeli tiket film, setelah film mulai diputar tidak bisa refund.
                </p>
              </div>

              <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded">
                <h3 className="font-bold text-red-900 mb-2">❌ 2. Ketidakpuasan dengan Konten</h3>
                <p className="text-gray-700">
                  Refund tidak diberikan jika Anda merasa soal "terlalu mudah" atau "terlalu sulit",
                  atau tidak sesuai ekspektasi personal. Semua soal dibuat sesuai standar CSCA dan
                  sudah divalidasi.
                </p>
              </div>

              <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded">
                <h3 className="font-bold text-red-900 mb-2">❌ 3. Berubah Pikiran</h3>
                <p className="text-gray-700">
                  "Saya berubah pikiran" atau "Saya tidak jadi ikut ujian" bukan alasan untuk refund
                  setelah akses diberikan.
                </p>
              </div>

              <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded">
                <h3 className="font-bold text-red-900 mb-2">❌ 4. Pelanggaran Terms of Service</h3>
                <p className="text-gray-700">
                  Jika akun Anda di-ban karena melanggar ToS (seperti merekam/membagikan soal),
                  tidak ada refund sama sekali.
                </p>
              </div>

              <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded">
                <h3 className="font-bold text-red-900 mb-2">❌ 5. Hasil Ujian Resmi Kurang Memuaskan</h3>
                <p className="text-gray-700">
                  Kami menyediakan latihan, bukan jaminan hasil. Hasil ujian resmi Anda adalah
                  tanggung jawab pribadi dan bukan grounds untuk refund.
                </p>
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-6 h-6 text-blue-600" />
              <h2 className="text-2xl font-bold text-gray-900 m-0">Prosedur Request Refund</h2>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Langkah 1: Hubungi Support</h3>
                <p className="text-gray-700 mb-2">Kirim request via:</p>
                <ul className="list-disc list-inside space-y-1 text-gray-700 ml-4">
                  <li>Email: <strong>hello@cscagateway.com</strong></li>
                  <li>WhatsApp: <strong>+62 811-8555-415</strong></li>
                </ul>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Langkah 2: Sertakan Informasi</h3>
                <ul className="list-disc list-inside space-y-1 text-gray-700 ml-4">
                  <li>Nama dan email akun Anda</li>
                  <li>Bukti pembayaran (screenshot transfer/receipt)</li>
                  <li>Deskripsi masalah dengan detail</li>
                  <li>Screenshot error (jika ada technical issue)</li>
                </ul>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Langkah 3: Verifikasi</h3>
                <p className="text-gray-700">
                  Tim kami akan verifikasi claim Anda dalam <strong>1-3 hari kerja</strong>. Kami akan
                  investigate apakah memenuhi kriteria refund.
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Langkah 4: Proses Refund</h3>
                <p className="text-gray-700">
                  Jika approved, refund akan diproses dalam <strong>7-14 hari kerja</strong> melalui
                  metode yang sama dengan pembayaran Anda.
                </p>
              </div>
            </div>
          </section>

          <section className="bg-yellow-50 border-2 border-yellow-400 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">⏰ Batas Waktu Request</h2>
            <div className="space-y-3 text-gray-700">
              <p>
                <strong>Technical Issue:</strong> Request refund dalam <strong>7 hari</strong> sejak
                pembayaran approved.
              </p>
              <p>
                <strong>Sistem Gagal Memberikan Akses:</strong> Request segera setelah Anda menyadari
                (maksimal 3 hari sejak approved).
              </p>
              <p className="text-sm italic text-gray-600 mt-4">
                Request di luar batas waktu akan dipertimbangkan case-by-case basis.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Alternatif Refund</h2>
            <p className="text-gray-700 mb-3">
              Dalam beberapa kasus, kami dapat menawarkan alternatif selain refund:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4 text-gray-700">
              <li><strong>Account Credit:</strong> Store credit untuk pembelian future packages</li>
              <li><strong>Package Upgrade:</strong> Upgrade ke paket yang lebih premium</li>
              <li><strong>Extension:</strong> Perpanjang masa akses</li>
              <li><strong>Package Swap:</strong> Ganti ke subject/level yang berbeda</li>
            </ul>
          </section>

          <section className="bg-green-50 border-2 border-green-600 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">💡 Tips Menghindari Masalah</h2>
            <ul className="list-disc list-inside space-y-2 text-gray-700">
              <li>Pastikan Anda memilih paket yang sesuai sebelum membayar</li>
              <li>Baca deskripsi paket dengan teliti</li>
              <li>Test akses segera setelah payment approved</li>
              <li>Report technical issue segera jangan ditunda</li>
              <li>Simpan bukti pembayaran dan komunikasi</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Kebijakan Fair Use</h2>
            <p className="text-gray-700">
              Kami berkomitmen untuk fair dengan semua customer. Namun, kami juga berhak menolak
              refund request yang clearly abuse sistem atau mencoba memanfaatkan kebijakan ini
              dengan niat buruk.
            </p>
          </section>

          <section className="bg-blue-50 border-2 border-blue-600 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">📞 Butuh Bantuan?</h2>
            <p className="text-gray-700 mb-4">
              Jika ada pertanyaan tentang refund policy atau ingin request refund:
            </p>
            <div className="space-y-2 text-gray-800">
              <p><strong>Email:</strong> hello@cscagateway.com</p>
              <p><strong>WhatsApp:</strong> +62 811-8555-415</p>
            </div>
            <p className="text-sm text-gray-600 mt-4">
              Tim support kami siap membantu Anda Mon-Sat, 09:00-18:00 WIB
            </p>
          </section>

          <div className="mt-8 p-4 bg-gray-100 rounded-lg">
            <p className="text-gray-700 text-sm">
              <strong>Catatan:</strong> Kebijakan ini sejalan dengan consumer protection laws Indonesia
              untuk produk digital. Dengan melakukan pembelian, Anda acknowledge bahwa Anda telah
              membaca dan memahami refund policy ini.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
