import { useState } from 'react';
import { GraduationCap, BookOpen, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface University {
  name: string;
  nameEn: string;
  rank: number;
  league: string;
  imageUrl: string;
  majors: string[];
}

const CHINESE_UNIVERSITIES: University[] = [
  {
    name: "清华大学",
    nameEn: "Tsinghua University",
    rank: 1,
    league: "C9 League",
    imageUrl: "https://images.pexels.com/photos/6303773/pexels-photo-6303773.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Computer Science", "Engineering", "Economics", "Architecture", "Physics", "Law"]
  },
  {
    name: "北京大学",
    nameEn: "Peking University",
    rank: 2,
    league: "C9 League",
    imageUrl: "https://images.pexels.com/photos/5935791/pexels-photo-5935791.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Computer Science", "Economics", "Law", "Medicine", "Chemistry", "Philosophy"]
  },
  {
    name: "复旦大学",
    nameEn: "Fudan University",
    rank: 3,
    league: "C9 League",
    imageUrl: "https://images.pexels.com/photos/7944097/pexels-photo-7944097.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Economics", "Medicine", "Computer Science", "Journalism", "Law", "Chemistry"]
  },
  {
    name: "上海交通大学",
    nameEn: "Shanghai Jiao Tong University",
    rank: 4,
    league: "C9 League",
    imageUrl: "https://images.pexels.com/photos/5538297/pexels-photo-5538297.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Engineering", "Medicine", "Computer Science", "Business", "Naval Architecture", "Automation"]
  },
  {
    name: "浙江大学",
    nameEn: "Zhejiang University",
    rank: 5,
    league: "C9 League",
    imageUrl: "https://images.pexels.com/photos/7551663/pexels-photo-7551663.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Computer Science", "Engineering", "Agriculture", "Medicine", "Management", "Chemistry"]
  },
  {
    name: "中国科学技术大学",
    nameEn: "University of Science and Technology of China",
    rank: 6,
    league: "C9 League",
    imageUrl: "https://images.pexels.com/photos/5940838/pexels-photo-5940838.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Physics", "Computer Science", "Chemistry", "Mathematics", "Engineering", "Nuclear Science"]
  },
  {
    name: "南京大学",
    nameEn: "Nanjing University",
    rank: 7,
    league: "C9 League",
    imageUrl: "https://images.pexels.com/photos/6303490/pexels-photo-6303490.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Physics", "Chemistry", "Computer Science", "Astronomy", "Geology", "Literature"]
  },
  {
    name: "哈尔滨工业大学",
    nameEn: "Harbin Institute of Technology",
    rank: 8,
    league: "C9 League",
    imageUrl: "https://images.pexels.com/photos/2166711/pexels-photo-2166711.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Aerospace Engineering", "Mechanical Engineering", "Computer Science", "Architecture", "Civil Engineering", "Robotics"]
  },
  {
    name: "西安交通大学",
    nameEn: "Xi'an Jiaotong University",
    rank: 9,
    league: "C9 League",
    imageUrl: "https://images.pexels.com/photos/5935224/pexels-photo-5935224.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Engineering", "Energy", "Medicine", "Business", "Electrical Engineering", "Materials Science"]
  },
  {
    name: "中国人民大学",
    nameEn: "Renmin University of China",
    rank: 10,
    league: "Project 211",
    imageUrl: "https://images.pexels.com/photos/6303642/pexels-photo-6303642.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Economics", "Law", "Journalism", "Public Administration", "Sociology", "Philosophy"]
  },
  {
    name: "北京师范大学",
    nameEn: "Beijing Normal University",
    rank: 11,
    league: "Project 211",
    imageUrl: "https://images.pexels.com/photos/7944230/pexels-photo-7944230.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Education", "Psychology", "Chinese Literature", "Geography", "History", "Environmental Science"]
  },
  {
    name: "武汉大学",
    nameEn: "Wuhan University",
    rank: 12,
    league: "Project 211",
    imageUrl: "https://images.pexels.com/photos/5538271/pexels-photo-5538271.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Law", "Economics", "Surveying and Mapping", "Computer Science", "Medicine", "Water Resources"]
  },
  {
    name: "中山大学",
    nameEn: "Sun Yat-sen University",
    rank: 13,
    league: "Project 211",
    imageUrl: "https://images.pexels.com/photos/7551426/pexels-photo-7551426.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Medicine", "Business", "Computer Science", "Biology", "Chemistry", "Marine Sciences"]
  },
  {
    name: "同济大学",
    nameEn: "Tongji University",
    rank: 14,
    league: "Project 211",
    imageUrl: "https://images.pexels.com/photos/5940765/pexels-photo-5940765.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Architecture", "Civil Engineering", "Urban Planning", "Environmental Engineering", "Automotive Engineering", "Medicine"]
  },
  {
    name: "南开大学",
    nameEn: "Nankai University",
    rank: 15,
    league: "Project 211",
    imageUrl: "https://images.pexels.com/photos/6303515/pexels-photo-6303515.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Chemistry", "Mathematics", "Economics", "History", "Physics", "Biology"]
  },
  {
    name: "北京航空航天大学",
    nameEn: "Beihang University",
    rank: 16,
    league: "Project 211",
    imageUrl: "https://images.pexels.com/photos/2166553/pexels-photo-2166553.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Aerospace Engineering", "Mechanical Engineering", "Computer Science", "Instrument Science", "Materials Science", "Automation"]
  },
  {
    name: "天津大学",
    nameEn: "Tianjin University",
    rank: 17,
    league: "Project 211",
    imageUrl: "https://images.pexels.com/photos/5935250/pexels-photo-5935250.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Chemical Engineering", "Architecture", "Mechanical Engineering", "Civil Engineering", "Management", "Pharmacy"]
  },
  {
    name: "华中科技大学",
    nameEn: "Huazhong University of Science and Technology",
    rank: 18,
    league: "Project 211",
    imageUrl: "https://images.pexels.com/photos/7944128/pexels-photo-7944128.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Engineering", "Medicine", "Optical Engineering", "Computer Science", "Mechanical Engineering", "Public Health"]
  },
  {
    name: "四川大学",
    nameEn: "Sichuan University",
    rank: 19,
    league: "Project 211",
    imageUrl: "https://images.pexels.com/photos/5538330/pexels-photo-5538330.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Medicine", "Stomatology", "Literature", "History", "Mathematics", "Chemistry"]
  },
  {
    name: "厦门大学",
    nameEn: "Xiamen University",
    rank: 20,
    league: "Project 211",
    imageUrl: "https://images.pexels.com/photos/7551570/pexels-photo-7551570.jpeg?auto=compress&cs=tinysrgb&w=1200",
    majors: ["Economics", "Accounting", "Chemistry", "Oceanography", "Statistics", "International Relations"]
  }
];

interface UniversitySelectorProps {
  onComplete: (university: string, major: string, imageUrl: string) => void;
}

export default function UniversitySelector({ onComplete }: UniversitySelectorProps) {
  const [selectedUniversity, setSelectedUniversity] = useState<University | null>(null);
  const [selectedMajor, setSelectedMajor] = useState('');
  const [showUniversityDropdown, setShowUniversityDropdown] = useState(false);
  const [showMajorDropdown, setShowMajorDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredUniversities = CHINESE_UNIVERSITIES.filter(uni =>
    uni.name.includes(searchQuery) ||
    uni.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
    uni.league.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = () => {
    if (selectedUniversity && selectedMajor) {
      onComplete(selectedUniversity.nameEn, selectedMajor, selectedUniversity.imageUrl);
    }
  };

  const canSubmit = selectedUniversity && selectedMajor;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto"
      >
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mb-4">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              Your Dream University
            </h1>
            <p className="text-gray-600">
              Choose your target university from C9 League and Project 211
            </p>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Select University
              </label>
              <div className="relative">
                <button
                  onClick={() => setShowUniversityDropdown(!showUniversityDropdown)}
                  className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-lg text-left flex items-center justify-between hover:border-blue-400 transition-colors"
                >
                  <span className={selectedUniversity ? 'text-gray-800' : 'text-gray-400'}>
                    {selectedUniversity ? (
                      <div>
                        <div className="font-semibold">{selectedUniversity.name} ({selectedUniversity.nameEn})</div>
                        <div className="text-sm text-gray-500">#{selectedUniversity.rank} · {selectedUniversity.league}</div>
                      </div>
                    ) : (
                      'Choose your dream university...'
                    )}
                  </span>
                  <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showUniversityDropdown ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {showUniversityDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute z-10 w-full mt-2 bg-white border-2 border-gray-200 rounded-lg shadow-xl max-h-80 overflow-hidden"
                    >
                      <div className="p-3 border-b">
                        <input
                          type="text"
                          placeholder="Search universities..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="overflow-y-auto max-h-64">
                        {filteredUniversities.map((uni) => (
                          <button
                            key={uni.nameEn}
                            onClick={() => {
                              setSelectedUniversity(uni);
                              setSelectedMajor('');
                              setShowUniversityDropdown(false);
                              setSearchQuery('');
                            }}
                            className="w-full px-4 py-3 text-left hover:bg-blue-50 transition-colors border-b last:border-b-0"
                          >
                            <div className="font-semibold text-gray-800">
                              #{uni.rank} {uni.name} ({uni.nameEn})
                            </div>
                            <div className="text-sm text-gray-500">{uni.league}</div>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {selectedUniversity && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <BookOpen className="w-4 h-4 inline mr-2" />
                  Select Major / Program
                </label>
                <div className="relative">
                  <button
                    onClick={() => setShowMajorDropdown(!showMajorDropdown)}
                    className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-lg text-left flex items-center justify-between hover:border-purple-400 transition-colors"
                  >
                    <span className={selectedMajor ? 'text-gray-800 font-medium' : 'text-gray-400'}>
                      {selectedMajor || 'Choose your major...'}
                    </span>
                    <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showMajorDropdown ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {showMajorDropdown && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute z-10 w-full mt-2 bg-white border-2 border-gray-200 rounded-lg shadow-xl max-h-64 overflow-y-auto"
                      >
                        {selectedUniversity.majors.map((major) => (
                          <button
                            key={major}
                            onClick={() => {
                              setSelectedMajor(major);
                              setShowMajorDropdown(false);
                            }}
                            className="w-full px-4 py-3 text-left hover:bg-purple-50 transition-colors border-b last:border-b-0 font-medium text-gray-700"
                          >
                            {major}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}

            {canSubmit && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-6 border-2 border-blue-200"
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <GraduationCap className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 mb-1">Your Goal</h3>
                    <p className="text-gray-700">
                      <span className="font-semibold">{selectedMajor}</span> at{' '}
                      <span className="font-semibold">{selectedUniversity.nameEn}</span>
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      {selectedUniversity.name} · {selectedUniversity.league}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          <motion.button
            whileHover={{ scale: canSubmit ? 1.02 : 1 }}
            whileTap={{ scale: canSubmit ? 0.98 : 1 }}
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={`w-full mt-8 py-4 rounded-xl font-bold text-lg transition-all ${
              canSubmit
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {canSubmit ? 'Start My Test' : 'Please select university and major'}
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
