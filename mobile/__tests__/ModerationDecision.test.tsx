import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";

/**
 * Moderation decision flow (F8).
 *
 * Three rules the queue depends on:
 *  1. nothing is decided until a decision is picked (submit stays disabled)
 *  2. the reason the moderator types reaches the audit log verbatim
 *  3. an already-decided report never offers the buttons again
 *
 * The GPS-vs-EXIF delta maths is pinned too — it is one of the seven
 * weighted signals the score is built from.
 */

const mockBack = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: mockBack }),
  useLocalSearchParams: () => ({ id: "42" }),
}));

jest.mock("@/features/admin/service", () => ({
  adminService: {
    reportDetail: jest.fn(),
    decide: jest.fn(async () => {}),
  },
}));

import ReportDetailScreen, { haversineKm } from "@/app/admin/reports/[id]";
import { ToastProvider } from "@/ui/Toast";
import { adminService } from "@/features/admin/service";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const mockDetail = adminService.reportDetail as jest.MockedFunction<
  typeof adminService.reportDetail
>;
const mockDecide = adminService.decide as jest.MockedFunction<typeof adminService.decide>;

const baseReport = {
  id: 42,
  report_code: "RPT-0042",
  photo_url: "https://example.com/photo.jpg",
  claimed_type: "Landslide",
  location_name: "Joshimath, Chamoli",
  details: "Debris across the single lane below the market.",
  credibility_score: 82,
  score_band: "high",
  status: "pending_moderation",
  reported_at: "2026-11-01T08:00:00Z",
  device_lat: 30.5,
  device_lng: 79.6,
  photo_exif_lat: 30.505,
  photo_exif_lng: 79.605,
  photo_exif_time: "2026-11-01T07:30:00Z",
  user_id: 7,
  moderator_note: null as string | null,
  users: { first_name: "Asha", last_name: "Rawat", email: "asha@example.com" },
  report_signals: [
    {
      id: 1,
      signal_name: "gps_delta",
      signal_value: "0.7 km",
      weight: 0.9,
      score_points: 18,
      description: "Device fix and photo EXIF agree",
    },
    {
      id: 2,
      signal_name: "rainfall_corroboration",
      signal_value: "62 mm/24h",
      weight: 0.8,
      score_points: 15,
      description: null,
    },
  ],
};

const renderDetail = async (report: typeof baseReport = baseReport) => {
  mockDetail.mockResolvedValue(report as any);
  const client = new QueryClient({
    // gcTime 0: no 5-minute cache-GC timer survives the test and blocks
    // the jest worker from exiting.
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  await render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <ReportDetailScreen />
      </ToastProvider>
    </QueryClientProvider>
  );
  // Wait for the query to settle.
  await screen.findByText("Landslide");
};

describe("moderation decision flow", () => {
  beforeEach(() => {
    mockBack.mockClear();
    mockDetail.mockClear();
    mockDecide.mockClear();
  });

  it("shows the signal breakdown and the GPS delta", async () => {
    await renderDetail();

    expect(screen.getByText("82/100 · high")).toBeTruthy();
    expect(screen.getByText("gps_delta")).toBeTruthy();
    expect(screen.getByText("+18.0")).toBeTruthy();
    expect(screen.getByText(/Delta: \d+\.\d{2} km/)).toBeTruthy();
    expect(screen.getByText(/Reporter: Asha Rawat/)).toBeTruthy();
  });

  it("keeps submit disabled until a decision is picked", async () => {
    await renderDetail();

    const submit = screen.getByTestId("decision-submit");
    expect(submit.props.accessibilityState?.disabled).toBe(true);
    expect(submit.props.onPress).toBeUndefined();

    await fireEvent.press(screen.getByTestId("decision-confirm"));
    expect(screen.getByTestId("decision-submit").props.accessibilityState?.disabled).toBe(false);
  });

  it("sends the chosen decision with the typed reason", async () => {
    await renderDetail();

    await fireEvent.changeText(screen.getByTestId("decision-reason"), "Two independent signals agree.");
    await fireEvent.press(screen.getByTestId("decision-reject"));
    await fireEvent.press(screen.getByTestId("decision-submit"));

    expect(mockDecide).toHaveBeenCalledWith("42", "reject", "Two independent signals agree.");
    expect(mockBack).toHaveBeenCalled();
  });

  it("falls back to the default reason when none is typed", async () => {
    await renderDetail();

    await fireEvent.press(screen.getByTestId("decision-request_info"));
    await fireEvent.press(screen.getByTestId("decision-submit"));

    expect(mockDecide).toHaveBeenCalledWith(
      "42",
      "request_info",
      "Moderation review completed."
    );
  });

  it("offers no decisions on an already-decided report", async () => {
    await renderDetail({ ...baseReport, status: "confirmed", moderator_note: "Confirmed by admin." });

    expect(screen.queryByTestId("decision-submit")).toBeNull();
    expect(screen.getByText("Already decided")).toBeTruthy();
    expect(screen.getByText(/Status: confirmed/)).toBeTruthy();
    expect(screen.getByText(/Confirmed by admin/)).toBeTruthy();
  });
});

describe("haversineKm", () => {
  it("measures one degree of longitude at the equator as ~111 km", () => {
    expect(haversineKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111.19, 0);
  });

  it("returns 0 for identical points", () => {
    expect(haversineKm({ lat: 30.5, lng: 79.6 }, { lat: 30.5, lng: 79.6 })).toBe(0);
  });
});
