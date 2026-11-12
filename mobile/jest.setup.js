/**
 * Jest setup.
 *
 * Native modules that have no JS implementation under the test runner are
 * stubbed here. Secrets are never logged — the Phase 2 gate greps for token
 * leakage into AsyncStorage and the console.
 */

/* eslint-disable @typescript-eslint/no-var-requires */

// expo-secure-store: an in-memory keychain, so auth-store tests can run.
jest.mock("expo-secure-store", () => {
  const store = new Map();
  return {
    getItemAsync: jest.fn(async (key) => (store.has(key) ? store.get(key) : null)),
    setItemAsync: jest.fn(async (key, value) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key) => {
      store.delete(key);
    }),
    __store: store,
  };
});

// AsyncStorage: the query persister touches it at module load.
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

// NetInfo: the offline banner subscribes on mount.
jest.mock("@react-native-community/netinfo", () => ({
  addEventListener: jest.fn(() => jest.fn()),
  fetch: jest.fn(async () => ({ isConnected: true, isInternetReachable: true })),
}));

jest.mock("expo-constants", () => ({
  __esModule: true,
  default: { expoConfig: { extra: {} }, manifest: null },
}));
