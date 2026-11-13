/**
 * `react-native-razorpay` ships no TypeScript declarations.
 *
 * Only the surface the app uses is declared here, so a wrong option name is a
 * compile error rather than a runtime surprise at the payment sheet.
 */
declare module "react-native-razorpay" {
  export interface RazorpayPaymentResult {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }

  export interface RazorpayOptions {
    key: string;
    order_id: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    prefill?: { contact?: string; name?: string; email?: string };
    notes?: Record<string, string>;
    theme?: { color?: string };
    modal?: { ondismiss?: () => void; backdropclose?: boolean };
  }

  const Razorpay: {
    open: (options: RazorpayOptions) => void;
  };

  export default Razorpay;
}
