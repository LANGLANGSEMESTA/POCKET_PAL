import { Mail, MessageCircle, Clock, MapPin, Send } from 'lucide-react';

export default function ContactUs() {
  const handleWhatsApp = () => {
    window.open('https://wa.me/628118555415?text=Halo%20CSCA%20Gateway%2C%20saya%20ingin%20bertanya%20tentang...', '_blank');
  };

  const handleEmail = () => {
    window.location.href = 'mailto:hello@cscagateway.com?subject=Pertanyaan tentang CSCA Gateway';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a365d] via-[#2d4a7c] to-[#1a365d] py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Hubungi Kami
          </h1>
          <p className="text-xl text-white/90">
            Punya pertanyaan? Kami siap membantu Anda!
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Contact Cards */}
          <div className="space-y-6">
            {/* WhatsApp */}
            <div className="bg-white rounded-xl shadow-xl p-8 hover:shadow-2xl transition-shadow">
              <div className="flex items-center gap-4 mb-6">
                <div className="bg-green-100 p-4 rounded-full">
                  <MessageCircle className="w-8 h-8 text-green-600" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">WhatsApp</h3>
                  <p className="text-gray-600">Respon Cepat & Real-time</p>
                </div>
              </div>

              <p className="text-gray-700 mb-6">
                Hubungi kami via WhatsApp untuk pertanyaan cepat, bantuan teknis, atau konsultasi
                tentang paket yang sesuai untuk Anda.
              </p>

              <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4 mb-6">
                <p className="text-green-900 font-semibold text-lg">
                  +62 811-8555-415
                </p>
              </div>

              <button
                onClick={handleWhatsApp}
                className="w-full bg-green-600 text-white py-4 rounded-lg font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-5 h-5" />
                Chat di WhatsApp
              </button>

              <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span>Response time: 1-3 jam (working hours)</span>
              </div>
            </div>

            {/* Email */}
            <div className="bg-white rounded-xl shadow-xl p-8 hover:shadow-2xl transition-shadow">
              <div className="flex items-center gap-4 mb-6">
                <div className="bg-blue-100 p-4 rounded-full">
                  <Mail className="w-8 h-8 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">Email</h3>
                  <p className="text-gray-600">Support & Pertanyaan Detail</p>
                </div>
              </div>

              <p className="text-gray-700 mb-6">
                Untuk pertanyaan yang lebih detail, komplain, atau issue yang memerlukan dokumentasi
                (screenshot, attachment), gunakan email.
              </p>

              <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 mb-6">
                <p className="text-blue-900 font-semibold text-lg">
                  hello@cscagateway.com
                </p>
              </div>

              <button
                onClick={handleEmail}
                className="w-full bg-blue-600 text-white py-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <Send className="w-5 h-5" />
                Kirim Email
              </button>

              <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span>Response time: 24-48 jam</span>
              </div>
            </div>
          </div>

          {/* Info & FAQ */}
          <div className="space-y-6">
            {/* Operating Hours */}
            <div className="bg-white rounded-xl shadow-xl p-8">
              <div className="flex items-center gap-3 mb-6">
                <Clock className="w-6 h-6 text-[#d4af37]" />
                <h3 className="text-2xl font-bold text-gray-900">Jam Operasional</h3>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="font-medium text-gray-700">Senin - Jumat</span>
                  <span className="text-gray-900 font-semibold">09:00 - 18:00 WIB</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="font-medium text-gray-700">Sabtu</span>
                  <span className="text-gray-900 font-semibold">09:00 - 15:00 WIB</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="font-medium text-gray-700">Minggu & Libur</span>
                  <span className="text-red-600 font-semibold">Tutup</span>
                </div>
              </div>

              <div className="mt-6 bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
                <p className="text-sm text-gray-700">
                  <strong>Catatan:</strong> Pesan di luar jam kerja akan dibalas pada hari kerja berikutnya.
                  Untuk urgent issues, gunakan WhatsApp.
                </p>
              </div>
            </div>

            {/* Common Topics */}
            <div className="bg-white rounded-xl shadow-xl p-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">
                Yang Sering Ditanyakan
              </h3>

              <div className="space-y-4">
                <div className="border-l-4 border-blue-600 pl-4">
                  <h4 className="font-semibold text-gray-900 mb-1">Cara Pembayaran</h4>
                  <p className="text-sm text-gray-600">
                    Transfer bank, upload bukti, tunggu approval admin (1-3 jam)
                  </p>
                </div>

                <div className="border-l-4 border-green-600 pl-4">
                  <h4 className="font-semibold text-gray-900 mb-1">Akses Tidak Muncul</h4>
                  <p className="text-sm text-gray-600">
                    Pastikan payment sudah approved. Cek email atau contact support
                  </p>
                </div>

                <div className="border-l-4 border-purple-600 pl-4">
                  <h4 className="font-semibold text-gray-900 mb-1">Technical Issues</h4>
                  <p className="text-sm text-gray-600">
                    Kirim screenshot error ke WhatsApp/Email untuk troubleshooting cepat
                  </p>
                </div>

                <div className="border-l-4 border-orange-600 pl-4">
                  <h4 className="font-semibold text-gray-900 mb-1">Refund Request</h4>
                  <p className="text-sm text-gray-600">
                    Baca refund policy, lalu contact via email dengan bukti pembayaran
                  </p>
                </div>

                <div className="border-l-4 border-red-600 pl-4">
                  <h4 className="font-semibold text-gray-900 mb-1">Account Issues</h4>
                  <p className="text-sm text-gray-600">
                    Lupa password, banned account, atau login problem? Email kami
                  </p>
                </div>
              </div>
            </div>

            {/* Office Info */}
            <div className="bg-white rounded-xl shadow-xl p-8">
              <div className="flex items-center gap-3 mb-6">
                <MapPin className="w-6 h-6 text-[#d4af37]" />
                <h3 className="text-2xl font-bold text-gray-900">Informasi</h3>
              </div>

              <div className="space-y-4 text-gray-700">
                <div>
                  <p className="font-semibold text-gray-900 mb-1">Platform</p>
                  <p className="text-sm">CSCA Gateway - Digital Learning Platform</p>
                </div>

                <div>
                  <p className="font-semibold text-gray-900 mb-1">Layanan</p>
                  <p className="text-sm">Simulasi Ujian CSCA Online</p>
                </div>

                <div>
                  <p className="font-semibold text-gray-900 mb-1">Bahasa Support</p>
                  <p className="text-sm">Indonesia, English, 中文 (Mandarin)</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 bg-gradient-to-r from-[#d4af37] to-[#f4d03f] rounded-xl shadow-2xl p-8 text-center">
          <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
            Siap Memulai Persiapan CSCA?
          </h3>
          <p className="text-gray-800 mb-6 max-w-2xl mx-auto">
            Jangan ragu untuk menghubungi kami jika ada pertanyaan. Tim kami siap membantu
            Anda menemukan paket latihan yang paling sesuai dengan kebutuhan!
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={handleWhatsApp}
              className="bg-green-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-5 h-5" />
              Chat WhatsApp
            </button>
            <button
              onClick={handleEmail}
              className="bg-white text-gray-900 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"
            >
              <Mail className="w-5 h-5" />
              Email Kami
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
