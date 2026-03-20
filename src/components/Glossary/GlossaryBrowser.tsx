import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Search,
  Star,
  Calculator,
  Atom,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  Heart,
  TrendingUp,
  Filter
} from 'lucide-react';

interface GlossaryTerm {
  id: string;
  subject: string;
  category: string;
  term_chinese: string;
  term_pinyin: string;
  term_english: string;
  definition_chinese: string;
  definition_pinyin: string;
  definition_english: string;
  example_chinese?: string;
  example_pinyin?: string;
  example_english?: string;
  difficulty_level: string;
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
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [expandedTermId, setExpandedTermId] = useState<string | null>(null);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);

  useEffect(() => {
    loadTerms();
    loadFavorites();
  }, [selectedSubject, selectedDifficulty]);

  const loadTerms = async () => {
    setLoading(true);
    let query = supabase
      .from('glossary_terms')
      .select('*')
      .eq('is_active', true)
      .order('term_english');

    if (selectedSubject !== 'all') {
      query = query.eq('subject', selectedSubject);
    }

    if (selectedDifficulty !== 'all') {
      query = query.eq('difficulty_level', selectedDifficulty);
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

  const incrementUsage = async (termId: string) => {
    await supabase.rpc('increment_term_usage', { term_id_param: termId });
  };

  const handleTermClick = (termId: string) => {
    if (expandedTermId !== termId) {
      incrementUsage(termId);
    }
    setExpandedTermId(expandedTermId === termId ? null : termId);
  };

  const filteredTerms = terms.filter(term => {
    const matchesSearch =
      searchQuery === '' ||
      term.term_chinese.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.term_pinyin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.term_english.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.definition_english.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFavorites = !showFavoritesOnly || favorites.has(term.id);

    return matchesSearch && matchesFavorites;
  });

  const subjects = [
    { id: 'all', name: 'All Subjects', icon: BookOpen, color: 'bg-gray-600' },
    { id: 'mathematics', name: 'Mathematics', icon: Calculator, color: 'bg-blue-600' },
    { id: 'physics', name: 'Physics', icon: Atom, color: 'bg-purple-600' },
    { id: 'chemistry', name: 'Chemistry', icon: FlaskConical, color: 'bg-green-600' }
  ];

  const difficultyColors: Record<string, string> = {
    basic: 'bg-green-100 text-green-800',
    intermediate: 'bg-yellow-100 text-yellow-800',
    advanced: 'bg-red-100 text-red-800'
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl p-8 mb-6"
        >
          <div className="flex items-center gap-4 mb-6">
            <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-4 rounded-xl">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Technical Glossary
              </h1>
              <p className="text-gray-600">
                Trilingual dictionary for Math, Physics & Chemistry terms
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in Chinese, Pinyin, or English..."
                className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-blue-500 focus:outline-none text-lg"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              {subjects.map((subject) => (
                <button
                  key={subject.id}
                  onClick={() => setSelectedSubject(subject.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all ${
                    selectedSubject === subject.id
                      ? `${subject.color} text-white shadow-lg`
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <subject.icon className="w-5 h-5" />
                  {subject.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 items-center">
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="px-4 py-2 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:outline-none"
              >
                <option value="all">All Levels</option>
                <option value="basic">Basic</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>

              <button
                onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all ${
                  showFavoritesOnly
                    ? 'bg-pink-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Heart className={`w-5 h-5 ${showFavoritesOnly ? 'fill-white' : ''}`} />
                Favorites ({favorites.size})
              </button>

              <div className="flex gap-2 ml-auto">
                <button
                  onClick={() => setShowPinyin(!showPinyin)}
                  className={`px-3 py-2 rounded-lg text-sm font-semibold ${
                    showPinyin ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  拼音
                </button>
                <button
                  onClick={() => setShowEnglish(!showEnglish)}
                  className={`px-3 py-2 rounded-lg text-sm font-semibold ${
                    showEnglish ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="bg-white rounded-2xl shadow-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              {filteredTerms.length} Terms
            </h2>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <TrendingUp className="w-4 h-4" />
              Sorted by English alphabetically
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading...</div>
          ) : filteredTerms.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No terms found. Try adjusting your filters.
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence>
                {filteredTerms.map((term) => (
                  <motion.div
                    key={term.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
                  >
                    <div
                      onClick={() => handleTermClick(term.id)}
                      className="p-4 cursor-pointer flex items-center justify-between hover:bg-gray-50"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="text-xl font-bold text-gray-900">
                            {term.term_chinese}
                          </h3>
                          <span className={`px-2 py-1 rounded text-xs font-semibold ${difficultyColors[term.difficulty_level]}`}>
                            {term.difficulty_level}
                          </span>
                          <span className="px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-700">
                            {term.subject}
                          </span>
                          <span className="px-2 py-1 rounded text-xs bg-blue-50 text-blue-700">
                            {term.category}
                          </span>
                        </div>
                        {showPinyin && (
                          <p className="text-gray-600 italic mb-1">{term.term_pinyin}</p>
                        )}
                        {showEnglish && (
                          <p className="text-gray-700 font-medium">{term.term_english}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(term.id);
                          }}
                          className="text-pink-500 hover:scale-110 transition-transform"
                        >
                          <Heart
                            className={`w-6 h-6 ${favorites.has(term.id) ? 'fill-pink-500' : ''}`}
                          />
                        </button>
                        {expandedTermId === term.id ? (
                          <ChevronUp className="w-6 h-6 text-gray-400" />
                        ) : (
                          <ChevronDown className="w-6 h-6 text-gray-400" />
                        )}
                      </div>
                    </div>

                    <AnimatePresence>
                      {expandedTermId === term.id && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-gray-200 bg-gray-50 overflow-hidden"
                        >
                          <div className="p-6 space-y-4">
                            <div>
                              <h4 className="font-semibold text-gray-900 mb-2">Definition:</h4>
                              <div className="space-y-2">
                                <p className="text-gray-800">{term.definition_chinese}</p>
                                {showPinyin && term.definition_pinyin && (
                                  <p className="text-gray-600 italic">{term.definition_pinyin}</p>
                                )}
                                {showEnglish && (
                                  <p className="text-gray-700">{term.definition_english}</p>
                                )}
                              </div>
                            </div>

                            {term.example_chinese && (
                              <div>
                                <h4 className="font-semibold text-gray-900 mb-2">Example:</h4>
                                <div className="space-y-2 bg-blue-50 p-4 rounded-lg">
                                  <p className="text-gray-800">{term.example_chinese}</p>
                                  {showPinyin && term.example_pinyin && (
                                    <p className="text-gray-600 italic">{term.example_pinyin}</p>
                                  )}
                                  {showEnglish && term.example_english && (
                                    <p className="text-gray-700">{term.example_english}</p>
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="flex items-center gap-4 text-sm text-gray-500 pt-2 border-t border-gray-200">
                              <span className="flex items-center gap-1">
                                <TrendingUp className="w-4 h-4" />
                                {term.usage_count} views
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
