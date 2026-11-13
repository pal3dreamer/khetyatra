import { Platform } from "react-native";

/**
 * Razorpay checkout.
 *
 * `react-native-razorpay` is a native module — it only exists inside a dev
 * client or a release build. The web target and the Jest runner have no such
 * module, so it is imported lazily and the absence is reported as a clear
 * error instead of a crash.
 */

export interface RazorpayPaymentResult {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayCheckoutOptions {
  key: string;
  order_id: string;
  amount: number; // in paise
  currency: string;
  name: string;
  description: string;
  prefill?: { contact?: string; name?: string; email?: string };
  notes?: Record<string, string>;
  theme?: { color?: string };
}

export class RazorpayUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RazorpayUnavailableError";
  }
}

type RazorpayModule = {
  open: (options: any) => void;
};

let cached: RazorpayModule | null = null;

const loadModule = async (): Promise<RazorpayModule> => {
  if (cached) return cached;
  try {
    const mod = await import("react-native-razorpay");
    const Razorpay = (mod as any).default ?? mod;
    if (typeof Razorpay?.open !== "function") {
      throw new Error("react-native-razorpay did not expose an `open` function");
    }
    cached = Razorpay as RazorpayModule;
    return cached;
  } catch (err: any) {
    throw new RazorpayUnavailableError(
      Platform.OS === "web"
        ? "Razorpay checkout is not available on the web target."
        : "Razorpay checkout needs a development build (npm run android / npm run ios)."
    );
  }
};

/**
 * Open the Razorpay checkout sheet.
 * Resolves with the payment result, or rejects with a "cancelled" error when
 * the user dismisses the sheet.
 */
export const openRazorpayCheckout = (
  options: RazorpayCheckoutOptions
): Promise<RazorpayPaymentResult> => {
  return loadModule().then(
    (Razorpay) =>
      new Promise<RazorpayPaymentResult>((resolve, reject) => {
        Razorpay.open({
          ...options,
          key: options.key,
          amount: options.amount,
          currency: options.currency,
          name: options.name,
          description: options.description,
          theme: options.theme ?? { color: "#027A48" },
          modal: {
            ondismiss: () => reject(new Error("checkout_cancelled")),
          },
        });
      })
  );
};

/** Convert rupees to paise — Razorpay's order amount unit. */
export const rupeesToPaise = (rupees: number): number => Math.round(rupees * 100);
