"""
update_app_hsk.py
=================
Tambah view hsk-tocfl ke App.tsx render section
+ update LandingPage untuk pass onNavigateHsk
"""

with open('src/App.tsx', 'r', encoding='utf-8') as f:
    app = f.read()

# 1. Tambah render hsk-tocfl setelah payment-success
old = "if (view === 'payment-success') return <PaymentSuccess onBack={() => setView('dashboard')} />;"
new = """if (view === 'payment-success') return <PaymentSuccess onBack={() => setView('dashboard')} />;
  if (view === 'hsk-tocfl') return <HskTocflPage onBack={() => setView('landing')} />;"""

if "hsk-tocfl') return" not in app:
    app = app.replace(old, new)
    print("✅ hsk-tocfl render added")
else:
    print("ℹ️  hsk-tocfl render already exists")

# 2. Update LandingPage call untuk user tidak login - tambah onNavigateHsk
old_lp = """        <LandingPage onNavigate={(newView) => setView(newView as AppView)} />"""
new_lp = """        <LandingPage onNavigate={(newView) => setView(newView as AppView)} onNavigateHsk={() => setView('hsk-tocfl')} />"""

if 'onNavigateHsk' not in app:
    app = app.replace(old_lp, new_lp)
    print("✅ LandingPage onNavigateHsk added (non-auth)")
else:
    print("ℹ️  onNavigateHsk already exists")

with open('src/App.tsx', 'w', encoding='utf-8') as f:
    f.write(app)

print("\n✅ App.tsx updated!")
