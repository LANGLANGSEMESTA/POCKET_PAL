import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { QRCodeSVG } from 'qrcode.react';
import { Download, Share2, Copy, Check } from 'lucide-react';

interface ShareableResultCardProps {
  userName: string;
  subject: 'Mathematics' | 'Chemistry' | 'Physics';
  score: number;
  predictedScore: number;
  easyCorrect: number;
  easyTotal: number;
  mediumCorrect: number;
  mediumTotal: number;
  hardCorrect: number;
  hardTotal: number;
  shareToken: string;
  testDate: string;
}

const UNIVERSITY_BACKGROUNDS = {
  Mathematics: {
    name: 'Tsinghua University',
    nameZh: '清华大学',
    image: 'https://images.unsplash.com/photo-1564981797816-1043664bf78d?w=1200&q=80',
    logo: '🏛️',
  },
  Chemistry: {
    name: 'Peking University',
    nameZh: '北京大学',
    image: 'https://images.unsplash.com/photo-1607237138185-eedd9c632b0b?w=1200&q=80',
    logo: '🏛️',
  },
  Physics: {
    name: 'Fudan University',
    nameZh: '复旦大学',
    image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1200&q=80',
    logo: '🏛️',
  },
};

export function ShareableResultCard(props: ShareableResultCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  const university = UNIVERSITY_BACKGROUNDS[props.subject];
  const shareUrl = `https://cscagateway.com/result/${props.shareToken}`;

  const shareText = `🎓 Skor CSCA Mock saya: ${props.score.toFixed(1)}/100
Subject: ${props.subject} | Prediksi: ${props.predictedScore.toFixed(0)}/10000

Siap kuliah di Tsinghua? Test kemampuan kamu dulu!
👉 cscagateway.com

#KuliahDiChina #CSCA2026 #BeasiswaChina`;

  const downloadAsPNG = async () => {
    if (!cardRef.current) return;

    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        backgroundColor: null,
        logging: false,
      });

      const link = document.createElement('a');
      link.download = `csca-result-${props.shareToken}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      console.error('Error downloading image:', error);
    } finally {
      setDownloading(false);
    }
  };

  const shareToWhatsApp = () => {
    const encodedText = encodeURIComponent(shareText);
    window.open(`https://wa.me/?text=${encodedText}`, '_blank');
  };

  const shareToTwitter = () => {
    const encodedText = encodeURIComponent(shareText);
    window.open(`https://twitter.com/intent/tweet?text=${encodedText}`, '_blank');
  };

  const shareToFacebook = () => {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      '_blank'
    );
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Error copying link:', error);
    }
  };

  const easyPercent = ((props.easyCorrect / props.easyTotal) * 100).toFixed(0);
  const mediumPercent = ((props.mediumCorrect / props.mediumTotal) * 100).toFixed(0);
  const hardPercent = ((props.hardCorrect / props.hardTotal) * 100).toFixed(0);

  return (
    <div className="space-y-6">
      <div
        ref={cardRef}
        className="relative w-full max-w-2xl mx-auto rounded-2xl overflow-hidden shadow-2xl"
        style={{ aspectRatio: '16/9' }}
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${university.image})`,
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/95 via-blue-800/90 to-indigo-900/95" />

        <div className="absolute top-0 right-0 w-64 h-64 opacity-10">
          <div className="text-9xl">{university.logo}</div>
        </div>

        <div className="relative h-full p-8 flex flex-col justify-between text-white">
          <div className="flex justify-between items-start">
            <div>
              <img
                src="/LOGO_CSCA-F.png"
                alt="CSCA Gateway"
                className="h-12 w-auto mb-2"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <h3 className="text-2xl font-bold">CSCA Mock Test Result</h3>
            </div>

            <div className="bg-white p-2 rounded">
              <QRCodeSVG value={shareUrl} size={80} />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-lg opacity-90">{props.userName}</p>
              <p className="text-sm opacity-75">{university.nameZh}</p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6">
              <div className="flex items-baseline gap-4 mb-4">
                <div>
                  <p className="text-sm opacity-90">Subject</p>
                  <p className="text-3xl font-bold">{props.subject}</p>
                </div>
                <div className="flex-1 text-right">
                  <p className="text-sm opacity-90">Score</p>
                  <p className="text-5xl font-bold">{props.score.toFixed(1)}</p>
                </div>
              </div>

              <div className="border-t border-white/20 pt-4 mb-4">
                <p className="text-sm opacity-90">Predicted CSCA Score</p>
                <p className="text-3xl font-bold">{props.predictedScore.toFixed(0)}</p>
                <p className="text-xs opacity-75">out of 10,000</p>
              </div>

              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-xs opacity-75">Easy</p>
                  <p className="text-xl font-bold">{easyPercent}%</p>
                  <p className="text-xs opacity-60">
                    {props.easyCorrect}/{props.easyTotal}
                  </p>
                </div>
                <div>
                  <p className="text-xs opacity-75">Medium</p>
                  <p className="text-xl font-bold">{mediumPercent}%</p>
                  <p className="text-xs opacity-60">
                    {props.mediumCorrect}/{props.mediumTotal}
                  </p>
                </div>
                <div>
                  <p className="text-xs opacity-75">Hard</p>
                  <p className="text-xl font-bold">{hardPercent}%</p>
                  <p className="text-xs opacity-60">
                    {props.hardCorrect}/{props.hardTotal}
                  </p>
                </div>
              </div>
            </div>

            <div className="text-center">
              <p className="text-sm opacity-90">Siap kuliah di Tsinghua?</p>
              <p className="text-lg font-bold">Test kemampuan kamu dulu!</p>
              <p className="text-sm opacity-75 mt-1">👉 cscagateway.com</p>
              <p className="text-xs opacity-60 mt-2">{props.testDate}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto space-y-4">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Share Your Results
          </h4>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
            <button
              onClick={downloadAsPNG}
              disabled={downloading}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <Download className="w-5 h-5" />
              {downloading ? 'Downloading...' : 'Download PNG'}
            </button>

            <button
              onClick={shareToWhatsApp}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
              </svg>
              WhatsApp
            </button>

            <button
              onClick={shareToTwitter}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-black text-white rounded-lg font-semibold hover:bg-gray-800 transition-colors"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              Twitter
            </button>

            <button
              onClick={shareToFacebook}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-700 text-white rounded-lg font-semibold hover:bg-blue-800 transition-colors"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              Facebook
            </button>

            <button
              onClick={copyLink}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 transition-colors"
            >
              {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-900 font-medium mb-2">
              For Instagram/TikTok/Threads:
            </p>
            <ol className="text-sm text-blue-800 space-y-1">
              <li>1. Click "Download PNG" above</li>
              <li>2. Open Instagram/TikTok/Threads app</li>
              <li>3. Create new post and upload the downloaded image</li>
              <li>4. Add caption with hashtags: #KuliahDiChina #CSCA2026 #BeasiswaChina</li>
            </ol>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-4">
          <p className="text-sm text-gray-600 text-center">
            Share link: <span className="font-mono text-blue-600">{shareUrl}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
