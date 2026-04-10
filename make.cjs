const fs = require('fs');

let content = fs.readFileSync('src/components/Pricing/PricingSection.tsx', 'utf8');

// Tambah state untuk subject selection
content = content.replace(
  "  const [loadingId, setLoadingId] = useState<string | null>(null);",
  "  const [loadingId, setLoadingId] = useState<string | null>(null);\n  const [pendingPkg, setPendingPkg] = useState<Package | null>(null);\n  const [secondSubject, setSecondSubject] = useState<'Chemistry' | 'Physics' | null>(null);"
);

// Ubah handlePayment untuk Combo harus pilih subject dulu
content = content.replace(
  "  const handlePayment = async (pkg: Package) => {",
  `  const isCombo = (pkg: Package) => pkg.language_mode === 'CN_COMBO' || pkg.language_mode === 'EN_COMBO';

  const handlePayment = async (pkg: Package) => {
    if (isCombo(pkg) && !secondSubject) {
      setPendingPkg(pkg);
      return;
    }`
);

// Tambah subject picker modal sebelum closing div
content = content.replace(
  "    </div>\n  );\n}",
  `      {pendingPkg && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setPendingPkg(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-lg text-[#212121] mb-1">Pilih Subject Kedua</h3>
            <p className="text-sm text-gray-500 mb-4">Math sudah otomatis termasuk. Pilih 1 subject tambahan:</p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {(['Chemistry', 'Physics'] as const).map(s => (
                <button key={s} onClick={() => setSecondSubject(s)}
                  className={'p-4 rounded-xl border-2 text-center transition-all ' + (secondSubject === s ? 'border-[#C62828] bg-red-50' : 'border-gray-200 hover:border-gray-300')}>
                  <div className="text-2xl mb-1">{s === 'Chemistry' ? '⚗️' : '⚡'}</div>
                  <div className="font-semibold text-sm">{s}</div>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setPendingPkg(null); setSecondSubject(null); }}
                className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm">Batal</button>
              <button onClick={() => { if (secondSubject) { const pkg = pendingPkg; setPendingPkg(null); handlePayment(pkg!); } }}
                disabled={!secondSubject}
                className="flex-1 py-2 rounded-xl bg-[#C62828] text-white font-semibold text-sm disabled:opacity-40">
                Lanjut Bayar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}`
);

fs.writeFileSync('src/components/Pricing/PricingSection.tsx', content, 'utf8');
console.log('Done!');