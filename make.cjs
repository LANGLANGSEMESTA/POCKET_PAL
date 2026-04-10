const fs = require('fs');

let content = fs.readFileSync('src/components/Pricing/PricingSection.tsx', 'utf8');

// Fix: gunakan fetch langsung instead of supabase.functions.invoke
content = content.replace(
  `      const { data, error: fnError } = await supabase.functions.invoke('create-midtrans-transaction', {
        body: { package_id: pkg.id, package_name: pkg.name, amount: pkg.price_idr, user_id: user.id, user_email: user.email },
      });
      if (fnError || !data?.snap_token) throw new Error(fnError?.message || 'Gagal mendapatkan token.');`,
  `      const resp = await fetch('https://fcptvhbgrvnopcvcvrwm.supabase.co/functions/v1/create-midtrans-transaction', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({package_id: pkg.id, package_name: pkg.name, amount: pkg.price_idr, user_id: user.id, user_email: user.email}),
      });
      const data = await resp.json();
      const fnError = !resp.ok ? data : null;
      if (!resp.ok || !data?.snap_token) throw new Error(data?.error || 'Gagal mendapatkan token.');`
);

fs.writeFileSync('src/components/Pricing/PricingSection.tsx', content, 'utf8');
console.log('Done!');