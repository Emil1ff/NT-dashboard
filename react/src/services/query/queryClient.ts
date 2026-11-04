import { QueryClient } from '@tanstack/react-query';

const browserQueryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60 * 1000 }
  }
});

export function getQueryClient(): QueryClient {
  return browserQueryClient;
}
