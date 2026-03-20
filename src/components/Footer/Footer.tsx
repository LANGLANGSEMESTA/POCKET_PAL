import { useState, useEffect } from 'react';
import { Mail, MessageCircle, Instagram, Facebook, Twitter, Linkedin } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface FooterProps {
  onNavigate: (page: string) => void;
}

interface SiteSettings {
  site_title: string;
  site_tagline: string;
  curriculum_year: string;
  contact_email: string;
  contact_phone: string;
  facebook_url: string;
  twitter_url: string;
  instagram_url: string;
  linkedin_url: string;
}

export default function Footer({ onNavigate }: FooterProps) {
  const [settings, setSettings] = useState<SiteSettings>({
    site_title: 'CSCA Gateway',
    site_tagline: 'Platform simulasi ujian CSCA terpercaya untuk persiapan ujian Anda.',
    curriculum_year: '2026',
    contact_email: 'hello@cscagateway.com',
    contact_phone: '+62 811-8555-415',
    facebook_url: '#',
    twitter_url: '#',
    instagram_url: '#',
    linkedin_url: '#'
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('key, value');

      if (error) throw error;

      if (data) {
        const settingsObj: any = {};
        data.forEach(item => {
          settingsObj[item.key] = item.value;
        });
        setSettings(prev => ({ ...prev, ...settingsObj }));
      }
    } catch (error) {
      console.error('Error loading site settings:', error);
    }
  };

  const handleWhatsApp = () => {
    const phone = settings.contact_phone.replace(/\D/g, '');
    window.open(`https://wa.me/${phone}`, '_blank');
  };

  const handleEmail = () => {
    window.location.href = `mailto:${settings.contact_email}`;
  };

  return (
    <footer className="bg-gray-900 text-white py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div>
            <h3 className="text-2xl font-bold text-[#d4af37] mb-4">{settings.site_title}</h3>
            <p className="text-gray-400 text-sm mb-4">
              {settings.site_tagline}
            </p>
            <div className="bg-blue-900/30 border border-blue-500/50 rounded-lg px-3 py-2 inline-block">
              <p className="text-blue-300 text-xs font-semibold">
                ✓ Updated for {settings.curriculum_year} CSCA Curriculum
              </p>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold text-lg mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => onNavigate('landing')}
                  className="text-gray-400 hover:text-white transition-colors text-sm"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('contact')}
                  className="text-gray-400 hover:text-white transition-colors text-sm"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold text-lg mb-4">Legal</h4>
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => onNavigate('privacy')}
                  className="text-gray-400 hover:text-white transition-colors text-sm"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('terms')}
                  className="text-gray-400 hover:text-white transition-colors text-sm"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('refund')}
                  className="text-gray-400 hover:text-white transition-colors text-sm"
                >
                  Refund Policy
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold text-lg mb-4">Hubungi Kami</h4>
            <div className="space-y-3">
              <div>
                <button
                  onClick={handleEmail}
                  className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm"
                >
                  <Mail className="w-4 h-4" />
                  {settings.contact_email}
                </button>
              </div>
              <div>
                <button
                  onClick={handleWhatsApp}
                  className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  {settings.contact_phone}
                </button>
              </div>

              {/* Social Media */}
              <div className="pt-4">
                <p className="text-sm text-gray-400 mb-3">Follow Us:</p>
                <div className="flex gap-3">
                  {settings.instagram_url && settings.instagram_url !== '#' && (
                    <a
                      href={settings.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-gray-800 p-2 rounded-full hover:bg-pink-600 transition-colors"
                      aria-label="Instagram"
                    >
                      <Instagram className="w-5 h-5" />
                    </a>
                  )}
                  {settings.facebook_url && settings.facebook_url !== '#' && (
                    <a
                      href={settings.facebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-gray-800 p-2 rounded-full hover:bg-blue-600 transition-colors"
                      aria-label="Facebook"
                    >
                      <Facebook className="w-5 h-5" />
                    </a>
                  )}
                  {settings.twitter_url && settings.twitter_url !== '#' && (
                    <a
                      href={settings.twitter_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-gray-800 p-2 rounded-full hover:bg-blue-400 transition-colors"
                      aria-label="Twitter"
                    >
                      <Twitter className="w-5 h-5" />
                    </a>
                  )}
                  {settings.linkedin_url && settings.linkedin_url !== '#' && (
                    <a
                      href={settings.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-gray-800 p-2 rounded-full hover:bg-blue-700 transition-colors"
                      aria-label="LinkedIn"
                    >
                      <Linkedin className="w-5 h-5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-gray-400 text-sm text-center md:text-left">
              © {settings.curriculum_year} {settings.site_title}. All rights reserved.
            </p>
            <div className="flex flex-wrap gap-4 text-xs text-gray-500">
              <button
                onClick={() => onNavigate('privacy')}
                className="hover:text-gray-300 transition-colors"
              >
                Privacy
              </button>
              <span>•</span>
              <button
                onClick={() => onNavigate('terms')}
                className="hover:text-gray-300 transition-colors"
              >
                Terms
              </button>
              <span>•</span>
              <button
                onClick={() => onNavigate('refund')}
                className="hover:text-gray-300 transition-colors"
              >
                Refund
              </button>
            </div>
          </div>
          <p className="text-center text-xs text-gray-600 mt-4">
            {settings.site_title} adalah platform latihan independen dan tidak berafiliasi dengan penyelenggara resmi ujian CSCA.
          </p>
        </div>
      </div>
    </footer>
  );
}
