import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode
} from 'react';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useParams
} from 'react-router-dom';
import { AppProviders } from '@core/providers/AppProviders';
import { DashboardHomeRedirect, RedirectToAccessibleSection } from '@core/access/AccessRouteGuard';
import { useI18n } from '@core/i18n/I18nProvider';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from '@core/i18n/i18n';
import { useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
import { DEFAULT_THEME, THEMES } from '@shared/components/themes/themeConfig';
import { fontVariables } from '@shared/components/themes/fontConfig';
import { AppSplash } from '@shared/components/AppSplash';
import HomePage from './index';
import '@shared/styles/globals.css';

const NotFound = lazy(() => import('./not-found'));
const LoginPage = lazy(() => import('./login'));
const DashboardLayout = lazy(() =>
  import('./DashboardLayout').then(({ DashboardLayout: Component }) => ({ default: Component }))
);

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
  'sales-returns/create': '/dashboard/sales-returns/list',
  'accounting/add-expense': '/dashboard/accounting/expenses',
  settings: '/dashboard/settings/general',
  warehouse: '/dashboard/warehouse/warehouses'
};

function routerBasename(): string {
  const configuredBase = import.meta.env.BASE_URL;
  if (configuredBase !== './') return configuredBase.replace(/\/$/, '') || '/';

  const documentDirectory = new URL('.', document.baseURI).pathname;
  return documentDirectory.replace(/\/$/, '') || '/';
}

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
  const { locale } = useI18n();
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
  if (!module) return <AppSplash locale={locale} />;
  if (module.default.constructor.name === 'AsyncFunction')
    return asyncContent ?? <AppSplash locale={locale} />;
  const Page = module.default as ComponentType<RoutePageProps>;
  return <Page {...props} />;
}

function RequireAuthentication() {
  const user = useAppSelector(selectCurrentUser);
  return user ? <Outlet /> : <Navigate to='/login' replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path='/index.html' element={<Navigate to='/' replace />} />
      <Route path='/' element={<HomePage />} />
      <Route path='/login' element={<LoginPage />} />
      <Route path='/dashboard' element={<RequireAuthentication />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<DashboardHomeRedirect />} />
          {Object.entries(redirects)
            .filter(([path]) => path)
            .map(([path, target]) => (
              <Route
                key={path}
                path={path}
                element={<RedirectToAccessibleSection fallback={target} />}
              />
            ))}
          {dashboardPages.map(({ path, load }) => (
            <Route key={path} path={path} element={<RoutedPage key={path} load={load} />} />
          ))}
          <Route path='*' element={<NotFound />} />
        </Route>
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
    <BrowserRouter basename={routerBasename()}>
      <AppProviders activeTheme={activeTheme} initialLocale={locale} initialUser={null}>
        <Suspense fallback={<AppSplash fullscreen locale={locale} />}>
          <AppRoutes />
        </Suspense>
      </AppProviders>
    </BrowserRouter>
  );
}
