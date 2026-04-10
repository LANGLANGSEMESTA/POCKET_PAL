const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf8');

// Fix 1: hapus duplikat payment-success
content = content.replace(
  "  if (view === 'payment-success') return <PaymentSuccess onBack={() => setView('dashboard')} />;\n  if (view === 'payment-success') return <PaymentSuccess onBack={() => setView('dashboard')} />;",
  "  if (view === 'payment-success') return <PaymentSuccess onBack={() => setView('dashboard')} />;"
);

// Fix 2: onUpgrade arahkan ke payment-success
content = content.replace(
  "onUpgrade={() => setView('landing')}",
  "onUpgrade={() => setView('payment-success')}"
);

fs.writeFileSync('src/App.tsx', content, 'utf8');
console.log('App.tsx fixed!');