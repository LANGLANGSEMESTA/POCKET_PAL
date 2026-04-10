const fs = require('fs');

let content = fs.readFileSync('src/components/Landing/LandingPage.tsx', 'utf8');

// Fix 1: Update interface language_mode type
content = content.replace(
  "language_mode: 'CN' | 'EN' | 'COMBO';",
  "language_mode: 'CN' | 'EN' | 'COMBO' | 'CN_COMBO' | 'EN_COMBO';"
);

// Fix 2: Update getTierBadge
content = content.replace(
  `  const getTierBadge = (languageMode: string) => {
    if (languageMode === 'CN') return language === 'en' ? 'Trilingual (ZH + Pinyin + EN)' : '三语题目（中文+拼音+英文）';
    if (languageMode === 'EN') return 'English Only';
    if (languageMode === 'COMBO') return language === 'en' ? 'Save 5% + Access CN & EN' : '节省5% + 访问中英文';
    return '';
  };`,
  `  const getTierBadge = (languageMode: string) => {
    if (languageMode === 'CN') return language === 'en' ? 'Trilingual (ZH + Pinyin + EN)' : '三语题目（中文+拼音+英文）';
    if (languageMode === 'EN') return 'English Only';
    if (languageMode === 'CN_COMBO') return language === 'en' ? 'Trilingual + Combo Subject' : '三语 + 组合科目';
    if (languageMode === 'EN_COMBO') return language === 'en' ? 'English + Combo Subject' : '英文 + 组合科目';
    return '';
  };`
);

// Fix 3: Update filteredPackages to use pricingTab + subjectType
content = content.replace(
  "  const filteredPackages = packages.filter(pkg => pkg.language_mode === pricingTab);",
  `  const getLanguageMode = () => {
    if (pricingTab === 'CN' && selectedSubject === 'Combo') return 'CN_COMBO';
    if (pricingTab === 'EN' && selectedSubject === 'Combo') return 'EN_COMBO';
    if (pricingTab === 'CN') return 'CN';
    if (pricingTab === 'EN') return 'EN';
    return 'CN';
  };
  const filteredPackages = packages.filter(pkg => pkg.language_mode === getLanguageMode());`
);

// Fix 4: Update pricingTab state type
content = content.replace(
  "  const [pricingTab, setPricingTab] = useState<'CN' | 'EN' | 'COMBO'>('CN');",
  "  const [pricingTab, setPricingTab] = useState<'CN' | 'EN'>('CN');"
);

// Fix 5: Update Step 1 - remove COMBO language, only CN and EN
content = content.replace(
  `              { mode: 'CN' as const, label: 'Mandarin', labelZh: '普通话', desc: 'Trilingual: 中文 + Pinyin + EN', icon: '🇨🇳' },
                { mode: 'EN' as const, label: 'English', labelZh: '英文', desc: 'English questions only', icon: '🌍' },
                { mode: 'COMBO' as const, label: 'COMBO', labelZh: '组合', desc: 'Both CN + EN · Save 5%', icon: '⭐' },`,
  `              { mode: 'CN' as const, label: 'Mandarin', labelZh: '普通话', desc: 'Trilingual: 中文 + Pinyin + EN', icon: '🇨🇳' },
                { mode: 'EN' as const, label: 'English', labelZh: '英文', desc: 'English questions only', icon: '🌍' },`
);

// Fix 6: Update Step 2 - replace subject options with Single vs Combo
content = content.replace(
  `              {[
                  { key: 'Mathematics', label: 'Mathematics', labelZh: '数学', icon: '📐' },
                  { key: 'Chemistry', label: 'Chemistry', labelZh: '化学', icon: '⚗️' },
                  { key: 'Physics', label: 'Physics', labelZh: '物理', icon: '⚡' },
                  { key: 'All', label: 'All Subjects', labelZh: '全科目', icon: '📚' },
                ].map(sub => (`,
  `              {[
                  { key: 'Single', label: 'Single Subject', labelZh: '单科目', icon: '📖', desc: 'Math / Chemistry / Physics' },
                  { key: 'Combo', label: 'Combo Subject', labelZh: '组合科目', icon: '📚', desc: 'Math (required) + 1 subject' },
                ].map(sub => (`
);

// Fix 7: Update subject card content to show desc
content = content.replace(
  `                    <div className="text-4xl mb-3">{sub.icon}</div>
                    <div className="font-bold text-[#212121]">{language === 'en' ? sub.label : sub.labelZh}</div>`,
  `                    <div className="text-4xl mb-3">{sub.icon}</div>
                    <div className="font-bold text-[#212121] mb-1">{language === 'en' ? sub.label : sub.labelZh}</div>
                    <div className="text-xs text-[#8D6E63]">{sub.desc}</div>`
);

// Fix 8: Update badge display in step 3
content = content.replace(
  `                  {pricingTab === 'CN' ? '🇨🇳 Mandarin' : pricingTab === 'EN' ? '🌍 English' : '⭐ COMBO'}`,
  `                  {pricingTab === 'CN' ? '🇨🇳 Mandarin' : '🌍 English'}`
);

// Fix 9: Update subject badge in step 3
content = content.replace(
  `                  {selectedSubject === 'All' ? '📚 All Subjects' : selectedSubject}`,
  `                  {selectedSubject === 'Combo' ? '📚 Combo Subject' : '📖 Single Subject'}`
);

// Fix 10: Back button label step 2
content = content.replace(
  "  ← {language === 'en' ? 'Back to Language' : '返回选择语言'}",
  "← {language === 'en' ? 'Back to Language' : '返回选择语言'}"
);

fs.writeFileSync('src/components/Landing/LandingPage.tsx', content, 'utf8');
console.log('LandingPage.tsx berhasil diupdate!');