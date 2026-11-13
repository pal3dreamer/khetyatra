import React from "react";
import { render, screen } from "@testing-library/react-native";

import { OrderSummary } from "@/ui/OrderSummary";
import { fromServerQuote, quote as predictQuote } from "@khetyatra/shared";

/**
 * The summary must display the SERVER's total — the exact amount that becomes
 * the Razorpay order — and must say so when the client's own prediction has
 * gone stale.
 */
describe("OrderSummary", () => {
  const serverQuote = fromServerQuote({
    nights: 3,
    guests: 2,
    stay_amount: 27_000,
    platform_fee: 1350,
    total_charged: 28_350,
  });

  it("shows the server's total, not the client's prediction", async () => {
    await render(<OrderSummary quote={serverQuote} nights={3} guests={2} />);
    // ₹28,350 is what the server charges.
    expect(screen.getByTestId("order-total")).toHaveTextContent("₹28,350");
  });

  it("breaks the price into the stay and the platform fee", async () => {
    await render(<OrderSummary quote={serverQuote} nights={3} guests={2} />);
    expect(screen.getByText(/Stay · 3 nights × 2 guests/)).toBeTruthy();
    expect(screen.getByText("₹27,000")).toBeTruthy();
    expect(screen.getByText("₹1,350")).toBeTruthy();
  });

  it("says nothing about a price change when the client agrees", async () => {
    const predicted = predictQuote(4500, 3, 2);
    await render(
      <OrderSummary quote={serverQuote} nights={3} guests={2} discrepancy={null} />
    );
    expect(screen.queryByText(/price changed/i)).toBeNull();
    expect(predicted.total).toBe(28_350);
  });

  it("warns when the client's prediction disagrees with the server", async () => {
    const stale = predictQuote(5000, 3, 2); // an old, higher rate
    await render(
      <OrderSummary
        quote={serverQuote}
        nights={3}
        guests={2}
        discrepancy={{ differs: true, delta: -3000 }}
      />
    );
    expect(screen.getByText(/price changed/i)).toBeTruthy();
    expect(stale.total).not.toBe(serverQuote.total);
  });

  it("singularises a single night and a single guest", async () => {
    const oneNight = fromServerQuote({
      nights: 1,
      guests: 1,
      stay_amount: 4500,
      platform_fee: 225,
      total_charged: 4725,
    });
    await render(<OrderSummary quote={oneNight} nights={1} guests={1} />);
    expect(screen.getByText(/Stay · 1 night × 1 guest/)).toBeTruthy();
  });
});
