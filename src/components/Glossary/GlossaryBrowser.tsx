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

  // ✅ LOAD DATA (FIXED)
  const loadTerms = async () => {
    setLoading(true);

    // 🔐 CEK LOGIN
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

  // ✅ FIX TIMING USER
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

  // 🔍 FILTER
  const filteredTerms = terms.filter(term => {
    const matchesSearch =
      searchQuery === '' ||
      term.term_zh.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.term_py.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.term_en.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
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
              <h1 className="text-3xl font-bold text-gray-900">Technical Glossary</h1>
              <p className="text-gray-600">CSCA Gateway - Trilingual dictionary</p>
            </div>
          </div>

          <div className="space-y-4">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-blue-500 focus:outline-none"
            />

            <div className="flex flex-wrap gap-3">
              {subjects.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedSubject(s.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold ${
                    selectedSubject === s.id
                      ? `${s.color} text-white`
                      : 'bg-gray-100 text-gray-700'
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
          ) : filteredTerms.length === 0 ? (
            <div className="text-center py-12">0 Terms found</div>
          ) : (
            <div className="space-y-2">
              {filteredTerms.map((term) => (
                <div key={term.id} className="border rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex justify-between">
                    <div>
                      <h3 className="text-xl font-bold">{term.term_zh}</h3>
                      <p>{term.term_py}</p>
                      <p>{term.term_en}</p>
                    </div>
                    <button onClick={() => toggleFavorite(term.id)}>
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