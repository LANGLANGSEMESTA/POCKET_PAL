import { FileText, AlertTriangle, Copyright, Shield } from 'lucide-react';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a365d] via-[#2d4a7c] to-[#1a365d] py-12 px-4">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-2xl p-8 md:p-12">
        <div className="flex items-center gap-3 mb-6">
          <FileText className="w-10 h-10 text-[#d4af37]" />
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Terms of Service</h1>
        </div>

        <p className="text-sm text-gray-600 mb-8">Terakhir diperbarui: April 2026</p>

        <div className="prose prose-lg max-w-none space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Penerimaan Syarat</h2>
            <p className="text-gray-700">
              Dengan mengakses dan menggunakan platform CSCA Gateway, Anda setuju untuk terikat oleh
              Terms of Service ini. Jika Anda tidak setuju, mohon untuk tidak menggunakan layanan kami.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Deskripsi Layanan</h2>
            <p className="text-gray-700">
              CSCA Gateway menyediakan platform simulasi ujian digital untuk persiapan CSCA
              (Chinese Scholastic Competence Assessment). Layanan mencakup:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4 text-gray-700">
              <li>Akses ke bank soal latihan</li>
              <li>Simulasi ujian dengan timer</li>
              <li>Analytics dan progress tracking</li>
              <li>Explanasi jawaban dan pembahasan</li>
              <li>Leaderboard dan gamification features</li>
            </ul>
          </section>

          <section className="bg-red-50 border-2 border-red-600 rounded-lg p-6">
            <div className="flex items-center gap-2 mb-4">
              <Copyright className="w-6 h-6 text-red-600" />
              <h2 className="text-2xl font-bold text-gray-900 m-0">3. Perlindungan Hak Cipta & Intellectual Property</h2>
            </div>
            <div className="space-y-4 text-gray-800">
              <p className="font-semibold text-lg">⚠️ ATURAN KETAT - WAJIB DIPATUHI:</p>
              <div className="bg-white border-2 border-red-500 p-4 rounded">
                <p className="font-bold text-red-700 mb-3">DILARANG KERAS:</p>
                <ul className="list-disc list-inside space-y-2 text-gray-800">
                  <li>Merekam layar (screenshot/screen recording) saat ujian berlangsung</li>
                  <li>Menyalin, menduplikasi, atau menyimpan soal-soal ujian dalam bentuk apapun</li>
                  <li>Membagikan soal, jawaban, atau materi ujian ke pihak lain</li>
                  <li>Mempublikasikan soal di social media, forum, atau platform apapun</li>
                  <li>Menjual atau mengkomersialkan materi yang didapat dari platform</li>
                  <li>Menggunakan tools/software untuk extract konten dari platform</li>
                </ul>
              </div>
              <div className="bg-yellow-100 border-2 border-yellow-600 p-4 rounded">
                <p className="font-bold text-gray-900 mb-2">Konsekuensi Pelanggaran:</p>
                <ul className="list-disc list-inside space-y-1 text-gray-800">
                  <li>Akun akan langsung di-banned PERMANEN</li>
                  <li>Tidak ada refund untuk pelanggar</li>
                  <li>Tindakan hukum sesuai UU Hak Cipta Indonesia</li>
                  <li>Blacklist dari semua layanan CSCA Gateway</li>
                </ul>
              </div>
              <p className="text-gray-700 italic">
                Semua materi ujian adalah hak cipta CSCA Gateway. Anda hanya mendapat lisensi personal,
                non-transferable untuk menggunakan materi dalam platform untuk keperluan belajar pribadi.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Akun & Keamanan</h2>
            <div className="space-y-3 text-gray-700">
              <p><strong>Tanggung Jawab Anda:</strong></p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Menjaga kerahasiaan password dan credentials</li>
                <li>Tidak membagikan akun ke orang lain</li>
                <li>Memberikan informasi yang akurat saat registrasi</li>
                <li>Segera memberitahu kami jika ada unauthorized access</li>
              </ul>
              <p className="mt-4"><strong>Kami berhak:</strong></p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Suspend atau terminate akun yang melanggar Terms</li>
                <li>Monitor aktivitas untuk detect penyalahgunaan</li>
                <li>Ban IP address yang terdeteksi melakukan cheating</li>
              </ul>
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-6 h-6 text-orange-600" />
              <h2 className="text-2xl font-bold text-gray-900 m-0">5. Anti-Cheating Policy</h2>
            </div>
            <div className="bg-orange-50 border-l-4 border-orange-600 p-4 rounded">
              <p className="text-gray-800 mb-3">Platform kami memiliki sistem anti-cheat yang mendeteksi:</p>
              <ul className="list-disc list-inside space-y-2 text-gray-700">
                <li>Tab switching selama ujian</li>
                <li>Copy-paste activities</li>
                <li>Pattern jawaban yang mencurigakan</li>
                <li>Multiple accounts dari device yang sama</li>
                <li>Akses abnormal atau automated tools</li>
              </ul>
              <p className="mt-3 text-gray-800 font-semibold">
                Pelanggaran akan mengakibatkan invalidasi skor dan possible account termination.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Pembayaran & Akses</h2>
            <div className="space-y-3 text-gray-700">
              <p><strong>Produk Digital:</strong></p>
              <p>
                Semua paket yang dijual adalah produk digital dengan akses otomatis setelah pembayaran
                berhasil diverifikasi.
              </p>
              <p><strong>Paket yang Tersedia:</strong></p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Mandarin (CN)</strong> — Soal trilingual (ZH + Pinyin + EN), pilihan Single Subject atau Combo Subject (Math + 1)</li>
                <li><strong>English (EN)</strong> — Soal bahasa Inggris saja, pilihan Single Subject atau Combo Subject (Math + 1)</li>
                <li><strong>Combo Subject</strong> — Akses 2 subject sekaligus: Mathematics (wajib) + Chemistry atau Physics</li>
              </ul>
              <p><strong>Tier Paket:</strong> Starter → Serius CSCA → Full Prep → Tahunan → Lifetime</p>
              <p><strong>Metode Pembayaran:</strong></p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>GoPay / GoPay Later</li>
                <li>Virtual Account (BCA, Mandiri, BNI, dan lainnya)</li>
                <li>Credit/Debit Card (Visa, Mastercard)</li>
                <li>ShopeePay</li>
                <li>QRIS</li>
              </ul>
              <p>
                Pembayaran diproses secara aman melalui payment gateway terpercaya yang telah terverifikasi.
              </p>
              <p><strong>Refund:</strong></p>
              <p>
                Karena sifat digital dengan akses instant, refund HANYA diberikan jika sistem gagal
                memberikan akses setelah pembayaran berhasil. Lihat{' '}
                <a href="/refund-policy" className="text-blue-600 hover:underline">Refund Policy</a>{' '}
                untuk detail.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Acceptable Use</h2>
            <p className="text-gray-700 mb-3">Anda setuju untuk TIDAK:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 text-gray-700">
              <li>Menggunakan platform untuk tujuan ilegal</li>
              <li>Mengganggu atau disrupt layanan</li>
              <li>Attempt untuk hack, reverse engineer, atau exploit sistem</li>
              <li>Upload virus, malware, atau harmful code</li>
              <li>Spam atau harass pengguna lain</li>
              <li>Impersonate orang lain atau CSCA Gateway staff</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Disclaimer</h2>
            <div className="bg-gray-100 border-l-4 border-gray-600 p-4 rounded text-gray-700">
              <p className="mb-3">
                CSCA Gateway adalah platform latihan INDEPENDEN dan TIDAK berafiliasi dengan
                penyelenggara resmi ujian CSCA.
              </p>
              <p>
                Materi yang kami sediakan adalah untuk persiapan dan latihan. Kami tidak menjamin
                bahwa soal di platform akan sama persis dengan soal ujian resmi. Results dari
                latihan tidak menjamin hasil ujian resmi Anda.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">9. Limitation of Liability</h2>
            <p className="text-gray-700">CSCA Gateway tidak bertanggung jawab atas:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 text-gray-700">
              <li>Kerugian akibat technical issues atau downtime</li>
              <li>Hasil ujian resmi Anda (kami hanya provide latihan)</li>
              <li>Keputusan admission atau acceptance oleh universitas</li>
              <li>Lost data akibat force majeure</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Perubahan Terms</h2>
            <p className="text-gray-700">
              Kami berhak mengubah Terms of Service kapan saja. Perubahan material akan diberitahukan
              via email. Dengan continue menggunakan layanan setelah perubahan, Anda setuju dengan
              Terms yang baru.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">11. Hukum yang Berlaku</h2>
            <p className="text-gray-700">
              Terms of Service ini diatur oleh hukum Indonesia. Segala dispute akan diselesaikan
              melalui arbitrase atau pengadilan di Indonesia.
            </p>
          </section>

          <section className="bg-blue-50 border-2 border-blue-600 rounded-lg p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-6 h-6 text-blue-600" />
              <h2 className="text-2xl font-bold text-gray-900 m-0">Pertanyaan?</h2>
            </div>
            <p className="text-gray-700 mb-4">
              Jika ada pertanyaan tentang Terms of Service, hubungi kami:
            </p>
            <div className="space-y-2 text-gray-800">
              <p><strong>Email:</strong> hello@cscagateway.com</p>
              <p><strong>WhatsApp:</strong> +62 811-8555-415</p>
            </div>
          </section>

          <div className="mt-8 p-4 bg-green-50 border-2 border-green-600 rounded-lg">
            <p className="text-gray-800 font-medium">
              ✅ Dengan mendaftar atau login, Anda menyatakan telah membaca, memahami, dan menyetujui
              semua terms di atas.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}