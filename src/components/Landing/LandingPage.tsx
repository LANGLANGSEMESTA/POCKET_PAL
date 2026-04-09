{/* Pricing Section */}
<div className="py-20 bg-white">
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div className="text-center space-y-4 mb-12">
      <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Choose Your Learning Path' : '选择你的学习路径'}</h2>
      <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Flexible packages designed for your success' : '为你的成功量身定制的灵活套餐'}</p>
    </div>

    {/* Step Indicator (Tetap seperti aslinya) */}
    <div className="flex items-center justify-center gap-2 mb-10">
      {[1, 2, 3].map(step => (
        <div key={step} className="flex items-center gap-2">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${pricingStep >= step ? 'bg-[#C62828] text-white' : 'bg-gray-200 text-gray-500'}`}>{step}</div>
          {step < 3 && <div className={`w-14 h-1 ${pricingStep > step ? 'bg-[#C62828]' : 'bg-gray-200'}`} />}
        </div>
      ))}
    </div>

    {/* pricingTab Switcher */}
    <div className="flex justify-center gap-3 mb-10">
      {(['CN', 'EN', 'COMBO'] as const).map((mode) => (
        <button
          key={mode}
          onClick={() => setPricingTab(mode)}
          className={`px-6 py-2 rounded-full font-bold text-sm transition-all border-2 ${
            pricingTab === mode 
              ? 'bg-[#C62828] text-white border-[#C62828]' 
              : 'bg-white text-gray-500 border-gray-200 hover:border-[#D4AF37]'
          }`}
        >
          {mode} MODE
        </button>
      ))}
    </div>

    {/* Info Badge */}
    <div className="text-center mb-10">
       <span className="px-4 py-2 bg-[#D4AF37]/10 text-[#8D6E63] rounded-lg text-sm font-bold border border-[#D4AF37]/30">
          {getTierBadge(pricingTab)}
       </span>
    </div>

    {/* Pricing Grid */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {filteredPackages.map((pkg) => {
        // LOGIKA PENENTU ANNUAL / MONTHLY / LIFETIME
        const isLifetime = pkg.package_type === 'lifetime' || pkg.tier === 'lifetime';
        const isAnnual = pkg.duration_days && pkg.duration_days >= 365;
        
        const durationText = isLifetime 
          ? (language === 'en' ? 'Lifetime' : '终身')
          : isAnnual 
            ? (language === 'en' ? 'Annual' : '年度')
            : (language === 'en' ? '30 Days' : '30天');

        return (
          <div key={pkg.id} className={`group p-8 bg-white rounded-2xl border-2 transition-all duration-300 flex flex-col ${
            isAnnual || isLifetime ? 'border-[#D4AF37] shadow-xl scale-[1.02]' : 'border-gray-100 hover:border-[#D4AF37]/50'
          }`}>
            <div className="mb-6">
              <div className="text-xs font-black text-[#D4AF37] uppercase tracking-widest mb-1">{pkg.tier}</div>
              <h3 className="text-xl font-bold text-gray-900">{pkg.name}</h3>
              <div className="mt-4">
                <div className="text-3xl font-black text-[#C62828]">{formatPrice(pkg, currency)}</div>
                <div className="text-xs font-bold text-gray-400 mt-1">/ {durationText} ACCESS</div>
              </div>
            </div>

            <ul className="space-y-4 mb-8 flex-grow">
              <li className="flex items-start gap-3 text-sm">
                <Check className="w-4 h-4 text-green-500 mt-0.5" />
                <span className="text-gray-600 font-medium">
                  <strong className="text-gray-900">{pkg.sessions_per_subject}</strong> {language === 'en' ? 'Mock Tests / Subject' : '每科模拟次数'}
                </span>
              </li>
              <li className="flex items-start gap-3 text-sm">
                <Check className="w-4 h-4 text-green-500 mt-0.5" />
                <span className="text-gray-600 font-medium">{language === 'en' ? 'Anti-Repeat System' : '题目不重复系统'}</span>
              </li>
              <li className="flex items-start gap-3 text-sm">
                <Check className="w-4 h-4 text-green-500 mt-0.5" />
                <span className="text-gray-600 font-medium">{language === 'en' ? 'Trilingual Discussion' : '三语详细解析'}</span>
              </li>
            </ul>

            <button 
              onClick={() => handleBuyNow(pkg)}
              className={`w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
                isAnnual || isLifetime 
                  ? 'bg-[#C62828] text-white shadow-lg hover:bg-[#A61F1F]' 
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
              }`}
            >
              {language === 'en' ? 'Buy Now' : '立即购买'}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  </div>
</div>