import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Search,
  Calculator,
  Atom,
  FlaskConical,
  Heart
} from 'lucide-react';

interface GlossaryTerm {
  id: string;
  subject: string;
  category: string;
  term_zh: string;
  term_py: string;
  term_en: string;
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
  // ✅ NEW: show only favorites toggle
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  // ✅ LOAD DATA
  const loadTerms = async () => {
    setLoading(true);

    if (!user) {
      console.log("USER BELUM LOGIN ❌");
      setTerms([]);
      setLoading(false);
      return;
    }

    console.log("USER LOGIN ✅", user.id);

    let query = supabase
      .from('technical_glossary')
      .select('*')
      .order('term_en');

    if (selectedSubject !== 'all') {
      query = query.eq('subject', selectedSubject);
    }

    const { data, error } = await query;

    if (error) {
      console.error("ERROR FETCH:", error);
      setTerms([]);
    } else {
      console.log("DATA MASUK ✅", data);
      setTerms(data);
    }

    setLoading(false);
  };

  // ✅ LOAD FAVORITES
  const loadFavorites = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('user_glossary_favorites')
      .select('term_id')
      .eq('user_id', user.id);

    if (error) {
      console.error("ERROR FAVORITES:", error);
      return;
    }

    if (data) {
      setFavorites(new Set(data.map((f: UserFavorite) => f.term_id)));
    }
  };

  useEffect(() => {
    if (user) {
      loadTerms();
      loadFavorites();
    }
  }, [user, selectedSubject]);

  // ⭐ FAVORITE TOGGLE
  const toggleFavorite = async (termId: string) => {
    if (!user) return;

    if (favorites.has(termId)) {
      await supabase
        .from('user_glossary_favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('term_id', termId);

      setFavorites(prev => {
        const newSet = new Set(prev);
        newSet.delete(termId);
        return newSet;
      });
    } else {
      await supabase
        .from('user_glossary_favorites')
        .insert({ user_id: user.id, term_id: termId });

      setFavorites(prev => new Set(prev).add(termId));
    }
  };

  // 🔍 FILTER — search + favorites
  const filteredTerms = terms.filter(term => {
    const matchesSearch =
      searchQuery === '' ||
      term.term_zh.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.term_py.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.term_en.toLowerCase().includes(searchQuery.toLowerCase());

    // ✅ NEW: filter by favorites
    const matchesFavorite = !showFavoritesOnly || favorites.has(term.id);

    return matchesSearch && matchesFavorite;
  });

  const subjects = [
    { id: 'all', name: 'All Subjects', icon: BookOpen, color: 'bg-gray-600' },
    { id: 'Mathematics', name: 'Mathematics', icon: Calculator, color: 'bg-blue-600' },
    { id: 'Physics', name: 'Physics', icon: Atom, color: 'bg-purple-600' },
    { id: 'Chemistry', name: 'Chemistry', icon: FlaskConical, color: 'bg-green-600' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4">
      <div className="max-w-7xl mx-auto">

        {/* ── HEADER CARD ── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg p-6 mb-4"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-3 rounded-xl">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Technical Glossary</h1>
              <p className="text-sm text-gray-500">CSCA Gateway · Trilingual Dictionary</p>
            </div>
          </div>

          {/* Search + controls row */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Chinese, Pinyin, or English…"
                className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-gray-200 focus:border-blue-500 focus:outline-none text-sm"
              />
            </div>

            {/* ✅ NEW: Favorites toggle button */}
            <button
              onClick={() => setShowFavoritesOnly(prev => !prev)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-colors ${
                showFavoritesOnly
                  ? 'bg-pink-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Heart className={`w-4 h-4 ${showFavoritesOnly ? 'fill-white' : ''}`} />
              {showFavoritesOnly ? 'Showing Favorites' : 'Show Favorites'}
            </button>
          </div>

          {/* Subject filter pills */}
          <div className="flex flex-wrap gap-2 mt-3">
            {subjects.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSubject(s.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                  selectedSubject === s.id
                    ? `${s.color} text-white`
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <s.icon className="w-4 h-4" />
                {s.name}
              </button>
            ))}
          </div>
        </motion.div>

        {/* ── RESULTS COUNT ── */}
        <p className="text-xs text-gray-500 mb-3 px-1">
          {loading ? 'Loading…' : `${filteredTerms.length} term${filteredTerms.length !== 1 ? 's' : ''} found`}
        </p>

        {/* ── TERM GRID ── */}
        <div className="bg-white rounded-2xl shadow-lg p-5">
          {loading ? (
            <div className="text-center py-16 text-gray-400">Loading…</div>
          ) : filteredTerms.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              {showFavoritesOnly ? 'No favorites yet. Tap ♡ to save terms.' : 'No terms found.'}
            </div>
          ) : (
            // ✅ 3-COLUMN GRID
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredTerms.map((term) => (
                <motion.div
                  key={term.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="border border-gray-200 rounded-xl p-3 hover:bg-gray-50 hover:border-gray-300 transition-colors flex justify-between items-start gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-base font-bold text-gray-900 leading-tight truncate">{term.term_zh}</p>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">{term.term_py}</p>
                    <p className="text-sm text-gray-700 truncate">{term.term_en}</p>
                    {/* Optional subject badge */}
                    {selectedSubject === 'all' && (
                      <span className={`inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                        term.subject === 'Mathematics' ? 'bg-blue-100 text-blue-700' :
                        term.subject === 'Physics' ? 'bg-purple-100 text-purple-700' :
                        term.subject === 'Chemistry' ? 'bg-green-100 text-green-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {term.subject}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => toggleFavorite(term.id)}
                    className="flex-shrink-0 mt-0.5 p-1 rounded-full hover:bg-pink-50 transition-colors"
                    aria-label={favorites.has(term.id) ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    <Heart
                      className={`w-5 h-5 transition-colors ${
                        favorites.has(term.id)
                          ? 'fill-pink-500 text-pink-500'
                          : 'text-gray-300 hover:text-pink-400'
                      }`}
                    />
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
