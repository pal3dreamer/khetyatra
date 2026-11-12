import { QueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import React from "react";

/**
 * Query client + persistence.
 *
 * Cached data that must survive a cold start (the notifications list, the
 * farms list) is persisted to AsyncStorage. Session tokens are NOT — they live
 * in SecureStore (core/auth-store.ts).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      retry: (failureCount, error: any) => {
        // Never retry an auth or permission failure — it will never succeed.
        const status = error?.status ?? 0;
        if (status === 401 || status === 403 || status === 404) return false;
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
    },
    mutations: { retry: 0 },
  },
});

export const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "khetyatra.query-cache",
  throttleTime: 2000,
});

/** Only these keys are persisted — booking/payment state is always re-fetched. */
export const persistOptions = {
  persister,
  maxAge: 24 * 60 * 60 * 1000,
  buster: "v1",
  dehydrateOptions: {
    shouldDehydrateQuery: (query: any) => {
      const key = query?.queryKey?.[0];
      return (
        typeof key === "string" &&
        ["farms", "farm", "warnings", "notifications", "bookings"].includes(key)
      );
    },
  },
};

export function QueryProvider({ children }: { children: React.ReactNode }) {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      {children}
    </PersistQueryClientProvider>
  );
}
