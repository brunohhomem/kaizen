/** 8000 becomes "8.000". */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
