declare module "*.css";

// Midtrans Snap Type Definitions
interface MidtransSnapPaymentOptions {
  onSuccess?: (result: any) => void;
  onPending?: (result: any) => void;
  onError?: (result: any) => void;
  onClose?: () => void;
}

interface MidtransSnapEmbedOptions extends MidtransSnapPaymentOptions {
  embedId: string;
}

interface MidtransSnap {
  pay(snapToken: string, options?: MidtransSnapPaymentOptions): void;
  embed(snapToken: string, options: MidtransSnapEmbedOptions): void;
  hide(): void;
  show(): void;
}

interface Window {
  snap?: MidtransSnap;
}
