import {create} from 'zustand';
import type {UpiPayee} from '~/utils/upi';

/** Hands the scanned UPI payee from the scanner screen back to the transaction form. */
interface ScanState {
  result: UpiPayee | null;
  setResult: (r: UpiPayee | null) => void;
}
export const useScan = create<ScanState>(set => ({
  result: null,
  setResult: result => set({result}),
}));
