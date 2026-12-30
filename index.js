// Small functions for cost calculators. Two rules: a blank field is unknown, not zero; round once, at the end.

// null = blank, NaN = invalid, otherwise a number
export function parseAmount(value) {
  const s = String(value ?? "").trim();
  if (s === "") return null;
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/.test(s)) return NaN;
  const amount = Number(s.replace(/,/g, ""));
  if (!Number.isFinite(amount) || (amount === 0 && /[1-9]/.test(s))) return NaN;
  return amount;
}

// Exact fractions with BigInt. Pass only text that parseAmount accepts.
export function exact(text) {                  // "0.005" -> 5/1000
  const [whole, frac = ""] = String(text).trim().replace(/,/g, "").split(".");
  return { n: BigInt(whole + frac), d: 10n ** BigInt(frac.length) };
}
export const add = (a, b) => ({ n: a.n * b.d + b.n * a.d, d: a.d * b.d });
export const mul = (a, b) => ({ n: a.n * b.n, d: a.d * b.d });
export const div = (a, b) => ({ n: a.n * b.d, d: a.d * b.n });

// Half up to the cent, for amounts of 0 or more. Returns whole cents as a BigInt.
export const toCents = (q) => (q.n * 200n + q.d) / (q.d * 2n);

// 1234567n -> "12345.67"
export function formatCents(cents) {
  const s = cents.toString().padStart(3, "0");
  return `${s.slice(0, -2)}.${s.slice(-2)}`;
}

/* monthlyCost({ planFee, clients, usage: [{ name, quantity, rate }], otherFees: [{ name, amount }] })
   Every value is the text the person typed. Rates are per single unit.
   Returns { errors } when anything needed is missing or invalid, with no total.
   Otherwise returns { total, perClient } as text with 2 decimals. */
export function monthlyCost({ planFee, clients, usage = [], otherFees = [] }) {
  const errors = {};
  let sum = { n: 0n, d: 1n };

  const fee = (field, text) => {
    const value = parseAmount(text);
    if (value === null) errors[field] = "Add an amount (0 if none)";
    else if (Number.isNaN(value)) errors[field] = "Enter an amount, 0 or more";
    else sum = add(sum, exact(text));
  };

  fee("planFee", planFee);
  otherFees.forEach((f, i) => fee(`otherFees.${i}`, f.amount));

  usage.forEach((line, i) => {
    const quantity = parseAmount(line.quantity);
    const rate = parseAmount(line.rate);
    if (quantity === null) errors[`usage.${i}.quantity`] = "Add a number (0 if none)";
    else if (Number.isNaN(quantity)) errors[`usage.${i}.quantity`] = "Enter a number, 0 or more";
    if (Number.isNaN(rate)) errors[`usage.${i}.rate`] = "Enter a rate, 0 or more";
    else if (rate === null && quantity > 0) errors[`usage.${i}.rate`] = "Rate needed";
    else if (quantity > 0) sum = add(sum, mul(exact(line.quantity), exact(line.rate)));
  });

  const count = parseAmount(clients);
  if (count === null) errors.clients = "Add your number of clients";
  else if (!Number.isSafeInteger(count) || count < 1 || /\.\d*[1-9]/.test(clients)) errors.clients = "Enter a whole number, 1 or more";

  if (Object.keys(errors).length) return { errors };
  return {
    total: formatCents(toCents(sum)),
    perClient: formatCents(toCents(div(sum, exact(clients)))),
  };
}
