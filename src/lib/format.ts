const ugx = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export const money = (amount: number) => `UGX ${ugx.format(amount)}`;

export const count = (n: number) => ugx.format(n);

export const percentOff = (price: number, was: number) =>
  Math.round((1 - price / was) * 100);
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** Short form for tiles and axes: 12.9M. */
export const short = (n: number) => compact.format(n);

export const percent = (share: number, digits = 0) => `${(share * 100).toFixed(digits)}%`;