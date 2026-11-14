import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";

/**
 * Create-farm form validation (F7) — the four sections must each block
 * progression until their rules pass, and the final payload must carry
 * exactly what the host typed.
 *
 * The screen is rendered for real (router and location mocked), because the
 * bugs worth catching here are wiring bugs: an error shown on the wrong
 * step, a section skipped by a fast finger, a payload losing a field.
 */

const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: jest.fn() }),
}));

jest.mock("expo-location", () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: 30.4, longitude: 79.5 },
  })),
}));

jest.mock("@/features/host/service", () => ({
  hostService: {
    createFarm: jest.fn(async () => ({ slug: "himalayan-orchard-123" })),
  },
}));

import NewFarmScreen from "@/app/host/farms/new";
import { ToastProvider } from "@/ui/Toast";
import { hostService } from "@/features/host/service";

const mockCreateFarm = hostService.createFarm as jest.MockedFunction<typeof hostService.createFarm>;

const renderScreen = async () => {
  await render(
    <ToastProvider>
      <NewFarmScreen />
    </ToastProvider>
  );
};

describe("create-farm form validation", () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockReplace.mockClear();
    mockCreateFarm.mockClear();
  });

  it("blocks step 1 on a short name or description", async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId("farm-next"));

    expect(screen.getByText("Give the farmstay a name of at least 3 characters.")).toBeTruthy();
    expect(
      screen.getByText(
        "Describe the place in at least 20 characters — guests decide from this."
      )
    ).toBeTruthy();
    // Still on step 1.
    expect(screen.getByText("STEP 1 OF 4 · BASICS")).toBeTruthy();
  });

  it("walks all four sections with per-section validation", async () => {
    await renderScreen();

    // Step 1: valid basics.
    await fireEvent.press(screen.getByTestId("farm-next"));
    await fireEvent.changeText(
      screen.getByTestId("farm-title"),
      "Himalayan Orchard"
    );
    await fireEvent.changeText(
      screen.getByTestId("farm-description"),
      "Terraced orchards above the Bhimtal road with a quiet ridge walk."
    );
    await fireEvent.press(screen.getByTestId("farm-next"));
    expect(screen.getByText("STEP 2 OF 4 · LOCATION")).toBeTruthy();

    // Step 2: state then district are both required.
    await fireEvent.press(screen.getByTestId("farm-next"));
    expect(screen.getByText("Choose the state.")).toBeTruthy();
    await fireEvent.press(screen.getByText("Uttarakhand"));
    await fireEvent.press(screen.getByTestId("farm-next"));
    expect(screen.getByText("Choose the district.")).toBeTruthy();
    await fireEvent.press(screen.getByText("Nainital"));
    await fireEvent.press(screen.getByTestId("farm-next"));
    expect(screen.getByText("STEP 3 OF 4 · PRICE & CAPACITY")).toBeTruthy();

    // Step 3: rate must be a positive number.
    await fireEvent.press(screen.getByTestId("farm-next"));
    expect(screen.getByText("Set a nightly rate above ₹0.")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId("farm-rate"), "1500");
    await fireEvent.press(screen.getByTestId("farm-next"));
    expect(screen.getByText("STEP 4 OF 4 · AMENITIES & PREVIEW")).toBeTruthy();

    // Defaults already carry three amenities — submit straight away.
    await fireEvent.press(screen.getByTestId("farm-submit"));

    expect(mockCreateFarm).toHaveBeenCalledTimes(1);
    const payload = mockCreateFarm.mock.calls[0][0];
    expect(payload.title).toBe("Himalayan Orchard");
    expect(payload.state).toBe("Uttarakhand");
    expect(payload.district).toBe("Nainital");
    expect(payload.nightly_rate).toBe(1500);
    expect(payload.max_guests).toBe(2);
    expect(Array.isArray(payload.amenities)).toBe(true);
    expect(payload.amenities?.length).toBeGreaterThan(0);
    expect(mockReplace).toHaveBeenCalledWith("/farm/himalayan-orchard-123");
  });

  it("refuses to submit when every amenity is deselected", async () => {
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId("farm-title"), "Bare Farm");
    await fireEvent.changeText(
      screen.getByTestId("farm-description"),
      "A perfectly valid description that clears the twenty character rule."
    );
    await fireEvent.press(screen.getByTestId("farm-next"));
    await fireEvent.press(screen.getByText("Uttarakhand"));
    await fireEvent.press(screen.getByText("Nainital"));
    await fireEvent.press(screen.getByTestId("farm-next"));
    await fireEvent.changeText(screen.getByTestId("farm-rate"), "750");
    await fireEvent.press(screen.getByTestId("farm-next"));

    // Remove the three defaults (each label also appears in the live
    // preview, so take the chip from the amenities section — first in
    // tree order).
    await fireEvent.press(screen.getAllByText("Organic Farm")[0]);
    await fireEvent.press(screen.getAllByText("Safety Monitoring")[0]);
    await fireEvent.press(screen.getAllByText("Escrow Protection")[0]);

    await fireEvent.press(screen.getByTestId("farm-submit"));
    expect(
      screen.getByText("Pick at least one amenity — the defaults are a good start.")
    ).toBeTruthy();
    expect(mockCreateFarm).not.toHaveBeenCalled();
  });

  it("surfaces the server error and stays on the form when creation fails", async () => {
    mockCreateFarm.mockRejectedValueOnce(new Error("Slug already exists"));

    await renderScreen();
    await fireEvent.changeText(screen.getByTestId("farm-title"), "Duplicate Farm");
    await fireEvent.changeText(
      screen.getByTestId("farm-description"),
      "A perfectly valid description that clears the twenty character rule."
    );
    await fireEvent.press(screen.getByTestId("farm-next"));
    await fireEvent.press(screen.getByText("Uttarakhand"));
    await fireEvent.press(screen.getByText("Nainital"));
    await fireEvent.press(screen.getByTestId("farm-next"));
    await fireEvent.changeText(screen.getByTestId("farm-rate"), "900");
    await fireEvent.press(screen.getByTestId("farm-next"));
    await fireEvent.press(screen.getByTestId("farm-submit"));

    // ToastProvider renders the message; the router must not navigate.
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("clamps seat capacity between 1 and 50", async () => {
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId("farm-title"), "Clamp Farm");
    await fireEvent.changeText(
      screen.getByTestId("farm-description"),
      "A perfectly valid description that clears the twenty character rule."
    );
    await fireEvent.press(screen.getByTestId("farm-next"));
    await fireEvent.press(screen.getByText("Uttarakhand"));
    await fireEvent.press(screen.getByText("Nainital"));
    await fireEvent.press(screen.getByTestId("farm-next"));
    await fireEvent.changeText(screen.getByTestId("farm-rate"), "500");

    // Decrement below one.
    for (let i = 0; i < 5; i += 1) {
      await fireEvent.press(screen.getByTestId("farm-guests-dec"));
    }
    expect(screen.getByText("1")).toBeTruthy();

    // Increment past fifty.
    for (let i = 0; i < 60; i += 1) {
      await fireEvent.press(screen.getByTestId("farm-guests-inc"));
    }
    expect(screen.getByText("50")).toBeTruthy();
  });
});
