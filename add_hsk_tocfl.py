"""
add_hsk_tocfl.py
================
1. Tambah view 'hsk-tocfl' ke App.tsx
2. Tambah AnnouncementBar ke LandingPage.tsx
"""
import re

# ── App.tsx ──────────────────────────────────────────
with open('src/App.tsx', 'r', encoding='utf-8') as f:
    app = f.read()

# 1. Tambah import
old_import = "import PaymentSuccess from './components/Payment/PaymentSuccess';"
new_import = """import PaymentSuccess from './components/Payment/PaymentSuccess';
import { HskTocflPage } from './components/Landing/HskTocflPage';"""
if 'HskTocflPage' not in app:
    app = app.replace(old_import, new_import)
    print("✅ Import added")

# 2. Tambah view type
old_type = "| 'privacy' | 'terms' | 'refund' | 'contact' | 'glossary' | 'payment-success';"
new_type = "| 'privacy' | 'terms' | 'refund' | 'contact' | 'glossary' | 'payment-success' | 'hsk-tocfl';"
if 'hsk-tocfl' not in app:
    app = app.replace(old_type, new_type)
    print("✅ View type added")

with open('src/App.tsx', 'w', encoding='utf-8') as f:
    f.write(app)

# ── LandingPage.tsx ───────────────────────────────────
with open('src/components/Landing/LandingPage.tsx', 'r', encoding='utf-8') as f:
    lp = f.read()

# Tambah onNavigateHsk prop ke interface
old_iface = "interface LandingPageProps {\n  onNavigate?: (view: 'login' | 'register' | 'free-practice') => void;\n}"
new_iface = """interface LandingPageProps {
  onNavigate?: (view: 'login' | 'register' | 'free-practice') => void;
  onNavigateHsk?: () => void;
}"""
if 'onNavigateHsk' not in lp:
    lp = lp.replace(old_iface, new_iface)
    print("✅ Interface updated")

# Tambah onNavigateHsk ke destructure
old_dest = "export default function LandingPage({ onNavigate"
if 'onNavigateHsk' not in lp:
    lp = lp.replace(
        "export default function LandingPage({ onNavigate }: LandingPageProps)",
        "export default function LandingPage({ onNavigate, onNavigateHsk }: LandingPageProps)"
    )
    print("✅ Destructure updated")

# Tambah AnnouncementBar sebelum return atau sebelum elemen pertama
announcement = """
  // Announcement bar component
  const AnnouncementBar = () => (
    <div
      onClick={onNavigateHsk}
      className="w-full bg-gradient-to-r from-[#C62828] via-[#B71C1C] to-[#7B1FA2] text-white py-2.5 px-4 text-center cursor-pointer hover:opacity-90 transition-opacity relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0id2hpdGUiIG9wYWNpdHk9IjAuMSIvPjwvc3ZnPg==')] opacity-30" />
      <div className="relative flex items-center justify-center gap-2 text-sm font-bold flex-wrap">
        <span className="animate-pulse">🔥</span>
        <span className="uppercase tracking-wider">NEW: HSK 3.0 & TOCFL 2026</span>
        <span className="hidden sm:inline text-yellow-300">—</span>
        <span className="hidden sm:inline text-yellow-200 font-normal">Simulator Pertama di Indonesia. Daftar Early Access →</span>
        <span className="sm:hidden text-yellow-200 text-xs">Daftar Sekarang →</span>
      </div>
    </div>
  );

"""

if 'AnnouncementBar' not in lp:
    # Insert before the main return
    lp = lp.replace("  return (\n    <div", announcement + "  return (\n    <div", 1)
    print("✅ AnnouncementBar component added")

# Tambah AnnouncementBar di awal return JSX
if '<AnnouncementBar />' not in lp:
    lp = lp.replace(
        "  return (\n    <div",
        "  return (\n    <div"
    )
    # Find the opening div and insert AnnouncementBar after it
    # Find pattern: return ( \n    <div className="...
    pattern = r'(  return \(\n    <div[^\n]*\n)'
    match = re.search(pattern, lp)
    if match:
        insert_pos = match.end()
        lp = lp[:insert_pos] + "      <AnnouncementBar />\n" + lp[insert_pos:]
        print("✅ AnnouncementBar inserted in JSX")

with open('src/components/Landing/LandingPage.tsx', 'w', encoding='utf-8') as f:
    f.write(lp)

print("\n✅ Semua selesai!")
print("Langkah selanjutnya:")
print("1. Copy HskTocflPage.tsx ke src/components/Landing/")
print("2. Update App.tsx render section untuk handle view hsk-tocfl")
print("3. Update LandingPage onNavigate untuk pass onNavigateHsk")
