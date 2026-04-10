const fs = require('fs');

let content = fs.readFileSync('src/components/Pricing/PricingSection.tsx', 'utf8');

content = content.replace(
  "        onSuccess: () => { if (onPaymentSuccess) onPaymentSuccess(); else setShowSuccess(true); },",
  "        onSuccess: () => { setTimeout(() => { if (onPaymentSuccess) onPaymentSuccess(); else setShowSuccess(true); }, 500); },"
);

fs.writeFileSync('src/components/Pricing/PricingSection.tsx', content, 'utf8');
console.log('Done!');