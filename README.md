# MIB POS layihələri

Bu repoda iki müstəqil frontend var:

| Qovluq | Texnologiya | Serverə yükləmə |
| --- | --- | --- |
| [`next/`](./next/) | Next.js | Node.js server və ya Docker tələb edir |
| [`react/`](./react/) | React, Vite, React Router | Yalnız `dist` statik faylları |

React versiyasını hazırlamaq üçün `react/` qovluğunda `npm ci` və `npm run build` işlədin; lokal yoxlama üçün `npm run preview` istifadə edin. Serverə yalnız `react/dist` qovluğunun içindəkiləri yükləyin. `dist` Git-ə daxil edilmir və hər klonda yenidən build olunmalıdır. Alt ünvanların yenilənməsi üçün serverdə SPA fallback `index.html`-ə yönəlməlidir. Ətraflı izah [`react/README.md`](./react/README.md) faylındadır.

Hər iki layihənin mənbə kodu ayrı saxlanılır. React versiyasındakı demo giriş və CRUD məlumatları brauzer yaddaşında işləyir; ortaq verilənlər bazası üçün ayrıca backend lazımdır.

Netlify deploy-u repodakı `netlify.toml` ilə React versiyasına yönəldilib: `react/` qovluğunda `npm run build` işləyir və `react/dist` yayımlanır. React Router alt ünvanları üçün `index.html` fallback qaydası da həmin faylda verilib.
