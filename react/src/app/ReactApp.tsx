import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { AppProviders } from '@core/providers/AppProviders';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from '@core/i18n/i18n';
import { Toaster } from '@shared/components/ui/Sonner';
import { DEFAULT_THEME, THEMES } from '@shared/components/themes/themeConfig';
import { fontVariables } from '@shared/components/themes/fontConfig';
import NotFound from './not-found';
import HomePage from './index';
import LoginPage from './login';
import DashboardHomePage from './dashboard';
import { DashboardLayout } from './DashboardLayout';
import '@shared/styles/globals.css';

type RoutePageProps = {
  params: Promise<Record<string, string>>;
  searchParams: Promise<Record<string, string>>;
};

type PageModule = {
  default: ComponentType<RoutePageProps> | ((props: RoutePageProps) => Promise<ReactNode>);
  generateMetadata?: (props: RoutePageProps) => Promise<{ title?: string }>;
};

const pageModules = import.meta.glob([
  './dashboard/**/index.tsx',
  '!./dashboard/index.tsx'
]) as Record<string, () => Promise<PageModule>>;

const redirects: Record<string, string> = {
  '': '/dashboard/overview',
  forms: '/dashboard/forms/basic',
  catalog: '/dashboard/catalog/weight-units',
  management: '/dashboard/users',
  marketing: '/dashboard/marketing/coupons',
  production: '/dashboard/production/orders',
  purchases: '/dashboard/purchases/list',
  settings: '/dashboard/settings/general',
  'sales-returns': '/dashboard/sales-returns/list',
  warehouse: '/dashboard/warehouse/warehouses'
};

function routePath(modulePath: string): string {
  return modulePath
    .replace(/^\.\/dashboard\/?/, '')
    .replace(/\/?index\.tsx$/, '')
    .split('/')
    .filter((segment) => segment && !/^\(.+\)$/.test(segment))
    .map((segment) => segment.replace(/^\[(.+)\]$/, ':$1'))
    .join('/');
}

const dashboardPages = Object.entries(pageModules)
  .map(([modulePath, load]) => ({ path: routePath(modulePath), load }))
  .filter(({ path }) => !(path in redirects));

function cookieValue(name: string): string | undefined {
  return document.cookie
    .split('; ')
    .find((item) => item.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

function RoutedPage({ load }: { load: () => Promise<PageModule> }) {
  const params = useParams();
  const location = useLocation();
  const [module, setModule] = useState<PageModule | null>(null);
  const [asyncContent, setAsyncContent] = useState<ReactNode>(null);
  const [error, setError] = useState<Error | null>(null);
  const paramsKey = JSON.stringify(params);
  const props = useMemo<RoutePageProps>(
    () => ({
      params: Promise.resolve(JSON.parse(paramsKey) as Record<string, string>),
      searchParams: Promise.resolve(Object.fromEntries(new URLSearchParams(location.search)))
    }),
    [paramsKey, location.search]
  );

  useEffect(() => {
    const refresh = () => {
      setError(null);
      setModule(null);
      setAsyncContent(null);
      load().then(setModule, (reason: unknown) =>
        setError(reason instanceof Error ? reason : new Error(String(reason)))
      );
    };
    window.addEventListener('app:refresh', refresh);
    return () => window.removeEventListener('app:refresh', refresh);
  }, [load]);

  useEffect(() => {
    let mounted = true;
    load().then(
      (loaded) => mounted && setModule(loaded),
      (reason: unknown) =>
        mounted && setError(reason instanceof Error ? reason : new Error(String(reason)))
    );
    return () => {
      mounted = false;
    };
  }, [load]);

  useEffect(() => {
    if (!module || module.default.constructor.name !== 'AsyncFunction') return;
    let mounted = true;
    Promise.resolve((module.default as (props: RoutePageProps) => Promise<ReactNode>)(props)).then(
      (content) => mounted && setAsyncContent(content),
      (reason: unknown) =>
        mounted && setError(reason instanceof Error ? reason : new Error(String(reason)))
    );
    return () => {
      mounted = false;
    };
  }, [module, props]);

  useEffect(() => {
    if (!module?.generateMetadata) return;
    let mounted = true;
    module.generateMetadata(props).then((metadata) => {
      if (mounted && metadata.title) document.title = metadata.title;
    });
    return () => {
      mounted = false;
    };
  }, [module, props]);

  if (error?.message === 'Page not found') return <NotFound />;
  if (error) {
    return (
      <div role='alert' className='p-6'>
        <p>{error.message}</p>
        <button
          type='button'
          className='mt-3 underline'
          onClick={() => {
            setError(null);
            window.dispatchEvent(new Event('app:refresh'));
          }}
        >
          Yenidən cəhd et
        </button>
      </div>
    );
  }
  if (!module) return null;
  if (module.default.constructor.name === 'AsyncFunction') return asyncContent;
  const Page = module.default as ComponentType<RoutePageProps>;
  return <Page {...props} />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path='/' element={<HomePage />} />
      <Route path='/login' element={<LoginPage />} />
      <Route path='/dashboard' element={<DashboardLayout />}>
        <Route index element={<DashboardHomePage />} />
        {Object.entries(redirects)
          .filter(([path]) => path)
          .map(([path, target]) => (
            <Route key={path} path={path} element={<Navigate to={target} replace />} />
          ))}
        {dashboardPages.map(({ path, load }) => (
          <Route key={path} path={path} element={<RoutedPage load={load} />} />
        ))}
        <Route path='*' element={<NotFound />} />
      </Route>
      <Route path='*' element={<NotFound />} />
    </Routes>
  );
}

export function ReactApp() {
  const activeThemeValue = cookieValue('active_theme');
  const activeTheme = THEMES.some(({ value }) => value === activeThemeValue)
    ? activeThemeValue!
    : DEFAULT_THEME;
  const localeValue = cookieValue(LOCALE_COOKIE);
  const locale = isLocale(localeValue) ? localeValue : DEFAULT_LOCALE;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dataset.theme = activeTheme;
    document.body.className = `bg-background overflow-x-hidden overscroll-none font-sans antialiased ${fontVariables}`;
  }, [activeTheme, locale]);

  return (
    <BrowserRouter>
      <AppProviders activeTheme={activeTheme} initialLocale={locale} initialUser={null}>
        <Toaster />
        <AppRoutes />
      </AppProviders>
    </BrowserRouter>
  );
}
