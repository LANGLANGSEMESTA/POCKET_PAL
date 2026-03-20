import { useState, useEffect } from 'react';
import { Share2, Facebook, Instagram, X, MessageCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { getUserReferralStats } from '../../lib/referral';

interface SocialShareProps {
  score: number;
  rank: number;
  shareToken: string;
  universityName?: string;
  majorName?: string;
  universityImageUrl?: string;
}

export default function SocialShare({ score, rank, shareToken, universityName, majorName, universityImageUrl }: SocialShareProps) {
  const { user } = useAuth();
  const [showQR, setShowQR] = useState(false);
  const [referralCode, setReferralCode] = useState('');

  useEffect(() => {
    loadReferralCode();
  }, [user]);

  const loadReferralCode = async () => {
    if (!user) return;
    const stats = await getUserReferralStats(user.id);
    if (stats) {
      setReferralCode(stats.referralCode);
    }
  };

  const baseUrl = window.location.origin;
  const shareUrl = referralCode
    ? `${baseUrl}?ref=${referralCode}`
    : `${baseUrl}?token=${shareToken}`;

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(shareUrl)}`;

  const getScoreMessage = (score: number): string => {
    const universityPart = universityName && majorName
      ? `\n\nI want to study ${majorName} at ${universityName}!`
      : '';

    if (score >= 90) {
      return `I just scored ${score.toFixed(1)}% on the CSCA Practice Platform and ranked #${rank}!${universityPart}\n\nTest your skills too and see how you rank! Join now and prove yourself!`;
    } else if (score >= 75) {
      return `Great achievement! I scored ${score.toFixed(1)}% on the CSCA Practice Platform and ranked #${rank}!${universityPart}\n\nChallenge yourself and discover your potential! Join us now!`;
    } else if (score >= 60) {
      return `I scored ${score.toFixed(1)}% on the CSCA Practice Platform and ranked #${rank}!${universityPart}\n\nWant to see how well you can do? Let's practice together!`;
    } else {
      return `I just tried the CSCA Practice Platform and ranked #${rank}!${universityPart}\n\nCurious about your skills? Try it too! Set 1 is FREE!`;
    }
  };

  const shareMessage = getScoreMessage(score);

  const handleShare = (platform: 'facebook' | 'instagram' | 'tiktok' | 'twitter' | 'whatsapp' | 'wechat') => {
    const text = `${shareMessage}\n\n${shareUrl}`;
    const encodedText = encodeURIComponent(text);
    const encodedUrl = encodeURIComponent(shareUrl);

    let shareLink = '';

    switch (platform) {
      case 'facebook':
        shareLink = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`;
        break;
      case 'twitter':
        shareLink = `https://twitter.com/intent/tweet?text=${encodedText}`;
        break;
      case 'whatsapp':
        shareLink = `https://wa.me/?text=${encodedText}`;
        break;
      case 'wechat':
        navigator.clipboard.writeText(text);
        alert('Text copied! Open WeChat and paste it in your Moments.\n\nTap "Show QR Code" to share the QR code too!');
        setShowQR(true);
        return;
      case 'instagram':
        navigator.clipboard.writeText(text);
        alert('Text copied! Open Instagram and paste it in your post/story.\n\nTap "Show QR Code" to share the QR code too!');
        setShowQR(true);
        return;
      case 'tiktok':
        navigator.clipboard.writeText(text);
        alert('Text copied! Open TikTok and paste it in your video caption.\n\nTap "Show QR Code" to share the QR code too!');
        setShowQR(true);
        return;
    }

    if (shareLink) {
      window.open(shareLink, '_blank', 'width=600,height=400');
    }
  };

  const copyToClipboard = () => {
    const text = `${shareMessage}\n\n${shareUrl}`;
    navigator.clipboard.writeText(text);
    alert('Link and message copied successfully!');
  };

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      {universityImageUrl && (
        <div className="relative h-48 overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${universityImageUrl})`,
              filter: 'blur(3px) brightness(0.7)',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/30 to-black/70" />
          {universityName && majorName && (
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <p className="text-sm font-medium opacity-90">My Dream University</p>
              <h3 className="text-2xl font-bold mb-1">{universityName}</h3>
              <p className="text-lg font-medium opacity-90">{majorName}</p>
            </div>
          )}
        </div>
      )}

      <div className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <Share2 className="w-8 h-8 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">Share Your Results!</h2>
        </div>

        <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4 mb-6">
          <p className="text-gray-800 whitespace-pre-line">{shareMessage}</p>
          <div className="mt-3 p-3 bg-white rounded border-2 border-dashed border-blue-300">
            <p className="text-sm font-mono text-blue-700 break-all">{shareUrl}</p>
          </div>
        </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleShare('whatsapp')}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-[#25D366] text-white rounded-lg font-semibold hover:bg-[#20BD5A] transition-colors"
        >
          <MessageCircle className="w-5 h-5" />
          WhatsApp
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleShare('wechat')}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-[#09B83E] text-white rounded-lg font-semibold hover:bg-[#08A638] transition-colors"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348zM5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178 1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18zm5.34 2.867c-1.797-.052-3.746.512-5.28 1.786-1.72 1.428-2.687 3.72-1.78 6.22.942 2.453 3.666 4.229 6.884 4.229.826 0 1.622-.12 2.361-.336a.722.722 0 0 1 .598.082l1.584.926a.272.272 0 0 0 .14.047c.134 0 .24-.111.24-.247 0-.06-.023-.12-.038-.177l-.327-1.233a.582.582 0 0 1-.023-.156.49.49 0 0 1 .201-.398C23.024 18.48 24 16.82 24 14.98c0-3.21-2.931-5.837-6.656-6.088V8.89c-.135-.01-.27-.027-.407-.03zm-2.53 3.274c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.969-.982zm4.844 0c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.969-.982z"/>
          </svg>
          WeChat
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleShare('facebook')}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-[#1877F2] text-white rounded-lg font-semibold hover:bg-[#166FE5] transition-colors"
        >
          <Facebook className="w-5 h-5" />
          Facebook
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleShare('twitter')}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-black text-white rounded-lg font-semibold hover:bg-gray-800 transition-colors"
        >
          <X className="w-5 h-5" />
          Twitter/X
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleShare('instagram')}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 text-white rounded-lg font-semibold hover:opacity-90 transition-opacity"
        >
          <Instagram className="w-5 h-5" />
          Instagram
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleShare('tiktok')}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-black text-white rounded-lg font-semibold hover:bg-gray-800 transition-colors"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
          </svg>
          TikTok
        </motion.button>
      </div>

        <div className="flex gap-3">
          <button
            onClick={copyToClipboard}
            className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
          >
            📋 Copy Link
          </button>

          <button
            onClick={() => setShowQR(!showQR)}
            className="flex-1 px-4 py-3 bg-blue-100 text-blue-700 rounded-lg font-semibold hover:bg-blue-200 transition-colors"
          >
            {showQR ? '🔼 Hide QR' : '📱 Show QR Code'}
          </button>
        </div>

        {showQR && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-6 text-center"
          >
            <div className="bg-white p-6 rounded-lg border-2 border-blue-300 inline-block">
              <img
                src={qrCodeUrl}
                alt="QR Code"
                className="w-64 h-64 mx-auto"
              />
              <p className="mt-4 text-sm text-gray-600">
                Scan this QR code to access the platform instantly!
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
