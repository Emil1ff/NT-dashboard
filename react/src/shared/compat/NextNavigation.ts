import { useLocation, useNavigate } from 'react-router-dom';

export function usePathname(): string {
  return useLocation().pathname;
}

export function useRouter() {
  const navigate = useNavigate();

  return {
    push: (href: string) => navigate(href),
    replace: (href: string) => navigate(href, { replace: true }),
    back: () => navigate(-1),
    forward: () => navigate(1),
    refresh: () => {
      window.dispatchEvent(new Event('app:refresh'));
    },
    prefetch: async (_href: string) => {}
  };
}

export function notFound(): never {
  throw new Error('Page not found');
}

export function redirect(path: string): never {
  throw new Error(`Route ${path} is handled by the client router`);
}
