import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MAX_CART_LINES, MAX_LINE_QUANTITY } from "../lib/constants.js";
import type { ProductDto } from "../types/api.js";

export interface CartItem {
  productId: string;
  productName: string;
  productCategory: string | null;
  priceList: { gbpMinor: number | null; eurMinor: number | null };
  quantity: number;
}

export type AddItemResult =
  { ok: true } | { ok: false; reason: "max_lines" | "max_quantity" | "not_purchasable" };

interface CartState {
  ownerEmail: string | null;
  items: CartItem[];
  couponCode: string | null;
  addItem: (product: ProductDto, qty?: number) => AddItemResult;
  setQuantity: (productId: string, qty: number) => void;
  removeItem: (productId: string) => void;
  setCoupon: (code: string | null) => void;
  setOwner: (email: string | null) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      ownerEmail: null,
      items: [],
      couponCode: null,

      addItem: (product, qty = 1) => {
        if (!product.purchasable || product.pricing?.unitPriceNetMinor == null) {
          return { ok: false, reason: "not_purchasable" };
        }

        const { items } = get();
        const existing = items.find((item) => item.productId === product.id);

        if (existing) {
          const nextQty = Math.min(existing.quantity + qty, MAX_LINE_QUANTITY);
          if (nextQty === existing.quantity) {
            return { ok: false, reason: "max_quantity" };
          }
          set({
            items: items.map((item) =>
              item.productId === product.id ? { ...item, quantity: nextQty } : item,
            ),
          });
          return { ok: true };
        }

        if (items.length >= MAX_CART_LINES) {
          return { ok: false, reason: "max_lines" };
        }

        set({
          items: [
            ...items,
            {
              productId: product.id,
              productName: product.name,
              productCategory: product.category,
              priceList: product.priceList,
              quantity: Math.min(qty, MAX_LINE_QUANTITY),
            },
          ],
        });
        return { ok: true };
      },

      setQuantity: (productId, qty) => {
        const clamped = Math.max(0, Math.min(qty, MAX_LINE_QUANTITY));
        if (clamped <= 0) {
          set({ items: get().items.filter((item) => item.productId !== productId) });
          return;
        }
        set({
          items: get().items.map((item) =>
            item.productId === productId ? { ...item, quantity: clamped } : item,
          ),
        });
      },

      removeItem: (productId) => {
        set({ items: get().items.filter((item) => item.productId !== productId) });
      },

      setCoupon: (code) => set({ couponCode: code }),

      setOwner: (email) => set({ ownerEmail: email }),

      clear: () => set({ ownerEmail: null, items: [], couponCode: null }),
    }),
    {
      name: "fena.cart.v2",
      partialize: (state) => ({
        ownerEmail: state.ownerEmail,
        items: state.items,
        couponCode: state.couponCode,
      }),
    },
  ),
);
