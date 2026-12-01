# MIB POS Dashboard — React

Bu layihə `NT-dashboard` mənbəyinin `src` və `public` qovluqlarından kopyalanıb, Next.js hissələri React Router və Vite üçün uyğunlaşdırılıb. Səhifələr `src/app/**/index.tsx` fayllarında saxlanır; Redux slice/thunk axınları və mövcud komponentlər istifadə olunur.

## Lokal işlətmə

Node.js 22 və npm ilə:

```bash
npm ci
npm run dev
```

## Serverə yükləmə

```bash
npm run build
npm run preview
```

`npm run preview` buildi lokalda düzgün kökdən açır. `dist/index.html` faylını VS Code Live Server ilə ayrıca açmayın: həmin server layihə kökünü servis etdikdə `/assets/...` sorğuları 404 verir.

Yalnız `dist` qovluğunun **içindəkiləri** statik saytın kök qovluğuna yükləyin. Təkcə `index.html` kifayət etmir: `assets`, `fonts` və digər fayllar da onun yanında eyni quruluşla olmalıdır. Başlanğıc faylı `index.html`-dir; Node.js prosesi və bütün repo serverdə lazım deyil.

React Router alt ünvanlarının səhifə yenilənəndə açılması üçün serverdə mövcud fayl tapılmadıqda `index.html` qaytarılmalıdır. Məsələn, Nginx-də `try_files $uri $uri/ /index.html;` qaydası istifadə oluna bilər.

## Məlumatların saxlanması

POS API konfiqurasiya edilmədikdə demo sessiya və demo məlumat dəyişiklikləri brauzerin `localStorage` yaddaşında saxlanır. POS API konfiqurasiya edildikdə giriş JWT ilə aparılır və biznes məlumatları Laravel API-dən oxunub orada saxlanır.

## Yoxlamalar

```bash
npm run typecheck
npm run lint
npm run build
```
# POS API connection

Set `VITE_POS_API_BASE_URL` to the Laravel POS origin and `VITE_POS_API_KEY` to its API client key before building. `VITE_POS_BRANCH_ID` is optional for an installation with a fixed branch. The browser receives these Vite values, so the key is a client identifier; JWT authentication and Laravel branch permissions must enforce access. The dashboard stores its JWT in session storage and sends `Api-Key`, `Authorization`, and `X-Branch-Id` on POS requests.

The transport catalog in `src/services/api/pos/posEndpoints.json` lists the 488 registered routes from `poss-v3-api`. `callPosEndpoint` validates method and path against that catalog.

When POS is configured, the dashboard uses Laravel for authentication, overview, catalog, products, customers, suppliers, warehouses, purchases, sales, marketing cards, coupons, users, reports and production lists. Accounting and settings routes also load live data; country, zone, city, expense category, and expense entry actions use Laravel. Demo records remain available only when POS is not configured. Production order creation uses the server's existing outbound integration workflow; the UI reports when that outbound sync fails. Branch and field permissions are enforced by Laravel.

The configured dashboard requires the Laravel API origin to allow its browser origin through CORS. The API key is visible to the browser, so issue a key intended for this public client and rely on JWT plus branch permissions for authorization. To test with disposable seeded data, see `poss/docs/demo-seeding.md` and set the demo API key only in a local environment.

