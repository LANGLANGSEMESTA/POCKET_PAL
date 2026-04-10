const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf8');

// Fix 1: tambah import PaymentSuccess
content = content.replace(
  "import AffiliateDashboard, { AffiliateGuide } from './components/Affiliate/AffiliateDashboard';",
  "import AffiliateDashboard, { AffiliateGuide } from './components/Affiliate/AffiliateDashboard';\nimport PaymentSuccess from './components/Payment/PaymentSuccess';"
);

// Fix 2: tambah payment-success ke AppView type
content = content.replace(
  "| 'privacy' | 'terms' | 'refund' | 'contact' | 'glossary';",
  "| 'privacy' | 'terms' | 'refund' | 'contact' | 'glossary' | 'payment-success';"
);

// Fix 3: tambah render payment-success setelah public pages
content = content.replace(
  "  if (view === 'privacy') return (<><PrivacyPolicy /><Footer onNavigate={setView} /></>);",
  "  if (view === 'payment-success') return <PaymentSuccess onBack={() => setView('dashboard')} />;\n  if (view === 'privacy') return (<><PrivacyPolicy /><Footer onNavigate={setView} /></>);"
);

fs.writeFileSync('src/App.tsx', content, 'utf8');
console.log('App.tsx berhasil diupdate!');