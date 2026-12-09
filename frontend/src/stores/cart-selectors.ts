import { MAX_CART_LINES } from "../lib/constants.js";
import { resolveUnitPriceMinor } from "../features/products/product-pricing.js";
import type { CartItem } from "./cart.store.js";

interface CartSelectorState {
  items: CartItem[];
}

export function selectLineCount(state: CartSelectorState): number {
  return state.items.length;
}

export function selectCanAddLine(state: CartSelectorState): boolean {
  return state.items.length < MAX_CART_LINES;
}

export function selectQuantityFor(productId: string) {
  return (state: CartSelectorState): number =>
    state.items.find((item) => item.productId === productId)?.quantity ?? 0;
}

export function selectEstimatedNetMinorFor(currency: string) {
  return (state: CartSelectorState): number =>
    state.items.reduce((sum, item) => {
      const unitPriceNetMinor = resolveUnitPriceMinor(item.priceList, currency);
      return unitPriceNetMinor === null ? sum : sum + unitPriceNetMinor * item.quantity;
    }, 0);
}

export function selectUnresolvableLinesFor(currency: string) {
  return (state: CartSelectorState): number =>
    state.items.filter((item) => resolveUnitPriceMinor(item.priceList, currency) === null).length;
}
