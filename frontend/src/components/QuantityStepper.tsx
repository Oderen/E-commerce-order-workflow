import { MAX_LINE_QUANTITY } from "../lib/constants.js";

interface QuantityStepperProps {
  quantity: number;
  onChange: (next: number) => void;
}

export function QuantityStepper({ quantity, onChange }: QuantityStepperProps) {
  return (
    <span className="quantity-stepper">
      <button type="button" disabled={quantity <= 1} onClick={() => onChange(quantity - 1)}>
        -
      </button>
      <input
        type="number"
        min={1}
        max={MAX_LINE_QUANTITY}
        step={1}
        inputMode="numeric"
        value={quantity}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (!Number.isNaN(next)) {
            onChange(next);
          }
        }}
      />
      <button
        type="button"
        disabled={quantity >= MAX_LINE_QUANTITY}
        onClick={() => onChange(quantity + 1)}
      >
        +
      </button>
    </span>
  );
}
