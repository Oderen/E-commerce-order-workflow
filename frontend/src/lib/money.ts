export function formatMoney(minor: number, currency: string): string {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(minor / 100);
}

export function formatVatRate(bps: number): string {
  return `${bps / 100}%`;
}
