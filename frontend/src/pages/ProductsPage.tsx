import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ErrorPanel } from "../components/ErrorPanel.js";
import { useProducts } from "../hooks/use-products.js";
import { PRODUCTS_PAGE_SIZE } from "../lib/constants.js";
import { formatMoney } from "../lib/money.js";
import { productCategoryLabels, unpurchasableReasonLabels } from "../lib/labels.js";
import { useCartStore, type AddItemResult } from "../stores/cart.store.js";
import { selectQuantityFor } from "../stores/cart-selectors.js";
import { useCustomerStore } from "../stores/customer.store.js";
import type { ProductDto } from "../types/api.js";

const addItemFailureMessages: Record<Exclude<AddItemResult, { ok: true }>["reason"], string> = {
  max_lines: "Your cart is full (maximum number of lines reached).",
  max_quantity: "You already have the maximum quantity of this item in your cart.",
  not_purchasable: "This product cannot be added to your cart.",
};

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get("category") ?? undefined;
  const offset = Number(searchParams.get("offset") ?? "0");
  const customerEmail = useCustomerStore((state) => state.customer?.email);
  const addItem = useCartStore((state) => state.addItem);
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});

  const { data, error, isLoading, reload } = useProducts({
    email: customerEmail,
    category,
    offset,
    limit: PRODUCTS_PAGE_SIZE,
  });

  function setCategory(nextCategory: string | undefined) {
    const next = new URLSearchParams(searchParams);
    if (nextCategory) {
      next.set("category", nextCategory);
    } else {
      next.delete("category");
    }
    next.delete("offset");
    setSearchParams(next);
  }

  function goToOffset(nextOffset: number) {
    const next = new URLSearchParams(searchParams);
    next.set("offset", String(nextOffset));
    setSearchParams(next);
  }

  function handleAddToCart(productId: string, product: ProductDto) {
    const result = addItem(product);
    if (!result.ok) {
      setAddErrors((prev) => ({ ...prev, [productId]: addItemFailureMessages[result.reason] }));
      return;
    }
    setAddErrors((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  }

  const meta = data?.meta;

  return (
    <div>
      <div className="page-header">
        <h1>Products</h1>
      </div>

      <nav className="pill-nav">
        <button
          type="button"
          aria-current={category === undefined}
          onClick={() => setCategory(undefined)}
        >
          All
        </button>
        {Object.entries(productCategoryLabels).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-current={category === value}
            onClick={() => setCategory(value)}
          >
            {label}
          </button>
        ))}
      </nav>

      <ErrorPanel error={error} onRetry={reload} />

      {isLoading && !data && <p>Loading products…</p>}

      <ul className="product-grid">
        {data?.data.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            error={addErrors[product.id]}
            onAddToCart={handleAddToCart}
          />
        ))}
      </ul>

      {meta && (
        <nav className="pagination">
          <button
            type="button"
            disabled={offset <= 0}
            onClick={() => goToOffset(Math.max(0, offset - PRODUCTS_PAGE_SIZE))}
          >
            Prev
          </button>
          <span>
            {offset + 1}-{Math.min(offset + PRODUCTS_PAGE_SIZE, meta.total)} of {meta.total}
          </span>
          <button
            type="button"
            disabled={offset + PRODUCTS_PAGE_SIZE >= meta.total}
            onClick={() => goToOffset(offset + PRODUCTS_PAGE_SIZE)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}

interface ProductCardProps {
  product: ProductDto;
  error: string | undefined;
  onAddToCart: (productId: string, product: ProductDto) => void;
}

function ProductCard({ product, error, onAddToCart }: ProductCardProps) {
  const quantityInCart = useCartStore(selectQuantityFor(product.id));
  const purchasable = product.purchasable;
  const priceLabel =
    product.pricing.unitPriceNetMinor != null
      ? formatMoney(product.pricing.unitPriceNetMinor, product.pricing.currency)
      : "—";
  const stockNote = product.unpurchasableReason
    ? unpurchasableReasonLabels[product.unpurchasableReason]
    : "In stock";

  return (
    <li className="product-card">
      <h2>{product.name}</h2>
      <p>{product.shortDescription}</p>
      <p className="product-card__price">{priceLabel}</p>
      <p className="product-card__note">{stockNote}</p>
      {purchasable && (
        <button
          type="button"
          className={quantityInCart > 0 ? "primary product-card__added" : "primary"}
          onClick={() => onAddToCart(product.id, product)}
        >
          {quantityInCart > 0 ? "Added to cart" : "Add to cart"}
        </button>
      )}
      {error && <p className="error-text">{error}</p>}
    </li>
  );
}
