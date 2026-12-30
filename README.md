# Unknown is not zero

Small JavaScript functions for cost calculators. No dependencies.

A calculator can have the right formula and still give a wrong answer. `Number("")` is `0` in JavaScript, so a blank rate quietly makes the bill too low. These functions follow two rules:

1. **A blank field is unknown, not zero.** A blank required field gives you an error and no total. You may leave the rate blank when its quantity is explicitly zero.
2. **Round once, at the end.** Amounts are kept as exact fractions with `BigInt`, so `1.005` rounds to `1.01`.

## Use it

Copy `index.js` into your project. It isn't on npm.

```js
import { monthlyCost } from "./index.js";

monthlyCost({
  planFee: "100",
  clients: "10",
  usage: [{ name: "Texts", quantity: "500", rate: "0.10" }],
  otherFees: [{ name: "Phone number", amount: "2.50" }],
});
// { total: "152.50", perClient: "15.25" }

monthlyCost({
  planFee: "100",
  clients: "10",
  usage: [{ name: "Texts", quantity: "500", rate: "" }],
});
// { errors: { "usage.0.rate": "Rate needed" } }
```

The numbers above are made up. Pass values as the text people typed. Rates are per single unit, and all amounts must be in one currency.

`perClient` is an average. It isn't what any one client costs you.

## Test it

```sh
npm test
```

Tested with Node.js 26.

## Where it comes from

- The reasoning behind each rule: [Unknown is not zero: building a cost calculator that doesn't lie](https://dev.to/umer_mehmood/unknown-is-not-zero-building-a-cost-calculator-that-doesnt-lie-2o9h)
- A live calculator built on the same rules: [Per Client Cost](https://perclientcost.online/gohighlevel-pricing), my independent guide to HighLevel costs for agencies. I may earn a commission if you buy HighLevel through my links.

Written by [Umer Mehmood](https://umermehmood.com) with AI help, and tested with the cases in `index.test.js`.

MIT licence.
