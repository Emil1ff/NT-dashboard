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
```

Yalnız `dist` qovluğunun **içindəkiləri** statik saytın kök qovluğuna yükləyin. Başlanğıc faylı `index.html`-dir; Node.js prosesi və bütün repo serverdə lazım deyil. `dist/assets`, `dist/fonts` və digər faylları da eyni quruluşla saxlayın.

React Router alt ünvanlarının səhifə yenilənəndə açılması üçün serverdə mövcud fayl tapılmadıqda `index.html` qaytarılmalıdır. Məsələn, Nginx-də `try_files $uri $uri/ /index.html;` qaydası istifadə oluna bilər.

## Məlumatların saxlanması

Girişin demo sessiyası və istifadəçi, məhsul, müştəri dəyişiklikləri brauzerin `localStorage` yaddaşında saxlanır. Redux davranışı qalır. Statik hostingdə hər brauzerin məlumatı ayrıdır; ortaq verilənlər bazası və təhlükəsiz real istifadəçi girişi üçün ayrıca server tərəfi lazımdır.

## Yoxlamalar

```bash
npm run typecheck
npm run lint
npm run build
```
