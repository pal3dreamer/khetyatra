import React from "react";
import { render, screen } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import "@/core/i18n";

// Offline by construction: the screen must never depend on a request, and
// `.env.local` points the client at a live deployment the suite must not touch.
jest.mock("@/features/alerts/service", () => ({
  warningService: {
    list: jest.fn(async () => {
      throw new Error("network is down");
    }),
  },
}));

import OfflineScreen from "@/app/offline";
import { warningService } from "@/features/alerts/service";

/**
 * F9 — the offline screen must work with zero network.
 *
 * Pinned here:
 *  1. last-cached alerts render without a request (stale-while-revalidate)
 *  2. the data time is shown, so a stale warning reads as stale (doc 03 §F9)
 *  3. emergency numbers never depend on a server
 *  4. a cached farm detail contributes its host's phone number, while the
 *     farm *sub*-queries (availability/risk) never do
 */
const pagedWarning = (id: number, title: string) => ({
  id,
  code: `W-${id}`,
  title,
  severity: "High",
  status: "Active",
  farmName: "Apple Blossom Retreat",
  region: "Nainital, Uttarakhand",
  hazard: "landslide",
  instructions: "",
  issuedAt: "2026-11-14T06:00:00Z",
  source: "IMD",
});

const warningsKey = ["warnings", { status: "Active" }];

let client: QueryClient;

beforeEach(() => {
  // Fresh client per test. gcTime stays at the default (not 0, as in other
  // suites): this screen reads *unobserved* cached farm queries, which
  // gcTime: 0 evicts before its effect runs. `clear()` in afterEach reaps the
  // query timers so jest can exit.
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, networkMode: "always" } },
  });
  jest.clearAllMocks();
});

afterEach(() => {
  client.clear();
});

const renderScreen = async () =>
  await render(
    <QueryClientProvider client={client}>
      <OfflineScreen />
    </QueryClientProvider>
  );

describe("Offline screen (F9)", () => {
  it("renders cached alerts with a last-updated timestamp and no network", async () => {
    client.setQueryData(warningsKey, {
      items: [pagedWarning(1, "Landslide risk on Ramgarh ridge")],
      nextOffset: null,
      hasMore: false,
    });

    await renderScreen();

    expect(screen.getByTestId("offline-screen")).toBeTruthy();
    expect(screen.getByText("Landslide risk on Ramgarh ridge")).toBeTruthy();
    expect(screen.getByTestId("offline-last-updated")).toBeTruthy();
    expect(screen.getByText(/Last updated/)).toBeTruthy();
    expect(warningService.list).not.toHaveBeenCalled();
  });

  it("shows the never-saved state when there is no cache at all", async () => {
    await renderScreen();

    expect(screen.getByText(/No alerts were saved on this device/)).toBeTruthy();
    expect(screen.queryByTestId("offline-last-updated")).toBeNull();
  });

  it("keeps emergency numbers on screen regardless of the cache", async () => {
    await renderScreen();

    expect(screen.getByTestId("offline-emergency")).toBeTruthy();
    expect(screen.getByText(/112/)).toBeTruthy();
    expect(screen.getByText(/1073/)).toBeTruthy();
  });

  it("adds a cached farm host number, ignoring availability sub-queries", async () => {
    client.setQueryData(["farm", "apple-blossom-retreat"], {
      title: "Apple Blossom Retreat",
      emergencyContact: "Caretaker Anand: +91 98765 11001",
    });
    // A sub-query under the same prefix must not surface as a host number.
    client.setQueryData(["farm", "apple-blossom-retreat", "availability", "2026-12"], {
      days: [],
    });

    await renderScreen();

    expect(screen.getByText(/Caretaker Anand: \+91 98765 11001/)).toBeTruthy();
    expect(screen.getAllByText(/Farm host/).length).toBe(1);
  });

  it("falls back to the empty state when the request fails", async () => {
    await renderScreen();

    expect(warningService.list).toHaveBeenCalledWith({ status: "Active", limit: 10 });
    expect(screen.getByText(/No alerts were saved on this device/)).toBeTruthy();
  });
});
