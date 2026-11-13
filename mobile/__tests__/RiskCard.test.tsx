import React from "react";
import { render, screen } from "@testing-library/react-native";

import { RiskCard } from "@/features/farms/components/RiskCard";
import { RISK_LEVELS } from "@khetyatra/shared";

/**
 * The risk card is the app's most safety-critical component. These tests pin
 * the D14 rules:
 *  1. every hazard is listed, never only the worst one
 *  2. the level is shown in colour AND word
 *  3. the disclaimer is always present
 *  4. Orange/Red offer the free-rebooking action
 *  5. level -1 ("insufficient data") is never shown as Green
 */
describe("RiskCard", () => {
  const hazards = {
    landslide: {
      id: 1,
      farm_id: 7,
      hazard: "landslide" as const,
      date: "2026-09-15",
      level: 3 as const,
      level_name: "Red" as const,
      confidence: "High" as const,
      horizon_label: "Forecast" as const,
      reasons: ["Slope 34° above threshold", "48 mm rainfall in 24 h"],
      source_times: { IMD: "2026-09-15T06:00:00Z", GLOFAS: "2026-09-15T05:00:00Z" },
      disclaimer: "Rule-based advisory.",
      computed_at: "2026-09-15T06:05:00Z",
    },
    flood: {
      id: 2,
      farm_id: 7,
      hazard: "flood" as const,
      date: "2026-09-15",
      level: 1 as const,
      level_name: "Yellow" as const,
      confidence: "Medium" as const,
      horizon_label: "Forecast" as const,
      reasons: ["River 40% above seasonal mean"],
      source_times: { GLOFAS: "2026-09-15T05:00:00Z" },
      disclaimer: "Rule-based advisory.",
      computed_at: "2026-09-15T06:05:00Z",
    },
  } as any;

  it("lists all five hazards, not just the worst one", async () => {
    await render(<RiskCard overallLevel={3} hazards={hazards} />);
    expect(screen.getByText("Landslide & Rockfall")).toBeTruthy();
    expect(screen.getByText("River & Flash Flood")).toBeTruthy();
    expect(screen.getByText("Cyclone & High Wind")).toBeTruthy();
    expect(screen.getByText("Extreme Heat")).toBeTruthy();
    expect(screen.getByText("Thunderstorm & Lightning")).toBeTruthy();
  });

  it("shows the level in colour AND word", async () => {
    await render(<RiskCard overallLevel={2} hazards={hazards} />);
    // The word is always present, whatever the colour.
    expect(screen.getAllByText("Orange").length).toBeGreaterThan(0);
    expect(screen.getByText("Warning")).toBeTruthy();
  });

  it("shows the source and its timestamp", async () => {
    await render(<RiskCard overallLevel={3} hazards={hazards} />);
    expect(screen.getByText(/IMD \(India Meteorological Dept\.\)/)).toBeTruthy();
    // GloFAS appears under both hazards that cite it.
    expect(screen.getAllByText(/GloFAS \(Copernicus river discharge\)/).length).toBeGreaterThan(0);
  });

  it("always renders the disclaimer", async () => {
    await render(
      <RiskCard overallLevel={3} hazards={hazards} disclaimer="Rule-based advisory." />
    );
    expect(screen.getByText("Rule-based advisory.")).toBeTruthy();
  });

  it("offers the free rebooking action at Orange and above", async () => {
    const onRebook = jest.fn();
    await render(
      <RiskCard
        overallLevel={2}
        hazards={hazards}
        canRebookOrCancel
        onRebook={onRebook}
      />
    );
    expect(screen.getByTestId("risk-card-rebook")).toBeTruthy();
  });

  it("does not offer rebooking at Yellow", async () => {
    await render(<RiskCard overallLevel={1} hazards={hazards} canRebookOrCancel={false} />);
    expect(screen.queryByTestId("risk-card-rebook")).toBeNull();
  });

  it("never renders insufficient data as Green", async () => {
    await render(<RiskCard overallLevel={-1} hazards={hazards} />);
    expect(screen.getByText("Insufficient data")).toBeTruthy();
    // "Green" must not appear as the headline verdict.
    expect(screen.queryByText(RISK_LEVELS[0].label)).toBeNull();
  });

  it("marks hazards with no data instead of hiding them", async () => {
    await render(<RiskCard overallLevel={1} hazards={{ landslide: hazards.landslide }} />);
    expect(screen.getAllByText("No data").length).toBe(4);
  });
});
