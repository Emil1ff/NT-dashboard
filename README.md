# MIB POS layihələri

Bu repoda iki müstəqil frontend var:

| Qovluq | Texnologiya | Serverə yükləmə |
| --- | --- | --- |
| [`next/`](./next/) | Next.js | Node.js server və ya Docker tələb edir |
| [`react/`](./react/) | React, Vite, React Router | Yalnız `dist` statik faylları |

React versiyasını hazırlamaq üçün `react/` qovluğunda `npm ci` və `npm run build` işlədin. Serverə yalnız `react/dist` qovluğunun içindəkiləri yükləyin. Alt ünvanların yenilənməsi üçün serverdə SPA fallback `index.html`-ə yönəlməlidir. Ətraflı izah [`react/README.md`](./react/README.md) faylındadır.

Hər iki layihənin mənbə kodu ayrı saxlanılır. React versiyasındakı demo giriş və CRUD məlumatları brauzer yaddaşında işləyir; ortaq verilənlər bazası üçün ayrıca backend lazımdır.
