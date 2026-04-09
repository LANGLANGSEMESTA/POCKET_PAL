import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Search,
  Calculator,
  Atom,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  Heart,
  TrendingUp
} from 'lucide-react';

interface GlossaryTerm {
  id: string;
  subject: string;
  category: string;
  term_zh: string; // Sesuai Python
  term_py: string; // Sesuai Python
  term_en: string; // Sesuai Python
  definition_zh?: string;
  definition_en?: string;
  usage_count: number;
}

interface UserFavorite {
  term_id: string;
}

export default function GlossaryBrowser() {
  const { user } = useAuth();
  const [terms, setTerms] = useState<GlossaryTerm[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [expandedTermId, setExpandedTermId] = useState<string | null>(null);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);

  useEffect(() => {
    loadTerms();
    loadFavorites();
  }, [selectedSubject]);

  const loadTerms = async () => {
    setLoading(true);
    // GANTI: dari 'glossary_terms' ke 'technical_glossary'
    let query = supabase
      .from('technical_glossary')
      .select('*')
      .order('term_en');

    if (selectedSubject !== 'all') {
      query = query.eq('subject', selectedSubject);
    }

    const { data, error } = await query;

    if (!error && data) {
      setTerms(data);
    }
    setLoading(false);
  };

  const loadFavorites = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('user_glossary_favorites')
      .select('term_id')
      .eq('user_id', user.id);

    if (data) {
      setFavorites(new Set(data.map((f: UserFavorite) => f.term_id)));
    }
  };

  const toggleFavorite = async (termId: string) => {
    if (!user) return;
    if (favorites.has(termId)) {
      await supabase.from('user_glossary_favorites').delete().eq('user_id', user.id).eq('term_id', termId);
      setFavorites(prev => {
        const newSet = new Set(prev);
        newSet.delete(termId);
        return newSet;
      });
    } else {
      await supabase.from('user_glossary_favorites').insert({ user_id: user.id, term_id: termId });
      setFavorites(prev => new Set(prev).add(termId));
    }
  };

  const filteredTerms = terms.filter(term => {
    const matchesSearch =
      searchQuery === '' ||
      term.term_zh.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.term_py.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.term_en.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFavorites = !showFavoritesOnly || favorites.has(term.id);
    return matchesSearch && matchesFavorites;
  });

  const subjects = [
    { id: 'all', name: 'All Subjects', icon: BookOpen, color: 'bg-gray-600' },
    { id: 'Mathematics', name: 'Mathematics', icon: Calculator, color: 'bg-blue-600' },
    { id: 'Physics', name: 'Physics', icon: Atom, color: 'bg-purple-600' },
    { id: 'Chemistry', name: 'Chemistry', icon: FlaskConical, color: 'bg-green-600' }
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-4 rounded-xl">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Technical Glossary</h1>
              <p className="text-gray-600">CSCA Gateway - Trilingual dictionary</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              {subjects.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedSubject(s.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all ${
                    selectedSubject === s.id ? `${s.color} text-white` : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  <s.icon className="w-5 h-5" />
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        <div className="bg-white rounded-2xl shadow-xl p-6">
          {loading ? (
            <div className="text-center py-12">Loading...</div>
          ) : (
            <div className="space-y-2">
              {filteredTerms.map((term) => (
                <div key={term.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-xl font-bold text-gray-900">{term.term_zh}</h3>
                        <span className="px-2 py-0.5 rounded text-xs bg-blue-100 text-blue-700">{term.subject}</span>
                      </div>
                      {showPinyin && <p className="text-gray-600 italic">{term.term_py}</p>}
                      {showEnglish && <p className="text-gray-700 font-medium">{term.term_en}</p>}
                    </div>
                    <button onClick={() => toggleFavorite(term.id)} className="text-pink-500">
                      <Heart className={`w-6 h-6 ${favorites.has(term.id) ? 'fill-pink-500' : ''}`} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}