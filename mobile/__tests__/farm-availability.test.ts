import { ApiError, apiGet } from "@/core/api";
import { farmService } from "@/features/farms/service";

jest.mock("@/core/api", () => ({
  ...jest.requireActual("@/core/api"),
  apiGet: jest.fn(),
}));

const get = jest.mocked(apiGet);

beforeEach(() => get.mockReset());

it("lets the picker open when the deployed API only accepts a date range", async () => {
  get.mockRejectedValueOnce(new ApiError("checkIn and checkOut query params are required", 400));

  await expect(farmService.availabilityMonth("apple-blossom-retreat", "2026-11")).resolves.toBeNull();
});

it("does not hide other calendar errors", async () => {
  const error = new ApiError("Invalid month", 400);
  get.mockRejectedValueOnce(error);

  await expect(farmService.availabilityMonth("apple-blossom-retreat", "bad-month")).rejects.toBe(error);
});

it("checks the full selected stay across months with both date parameters", async () => {
  get.mockResolvedValueOnce({ success: true, data: { maxGuests: 10, bookedGuests: 8, availableSeats: 2 } });

  await expect(farmService.availabilityWindow("apple-blossom-retreat", "2026-11-30", "2026-12-02"))
    .resolves.toEqual({ maxGuests: 10, bookedGuests: 8, availableSeats: 2 });
  expect(get).toHaveBeenCalledWith("/farms/apple-blossom-retreat/availability", {
    query: { checkIn: "2026-11-30", checkOut: "2026-12-02" },
  });
});
