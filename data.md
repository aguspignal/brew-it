# Caffeine Tracker

## 1. What the app does

- Log caffeine intake (mainly coffee): when, what, how much, and over how long.
- Estimate mg of caffeine per drink from drink type, brew method, beans and dose.
- Show caffeine in the body now, a curve for the past and next 24 h, the projected amount at bedtime (bedtime is a range), and when it drops below a certain level (sleep threshold 60 mg at bedtime, bedtime 23-00hs, both can be changed by the user.).
- Show daily totals against intake guidelines.

## 2. Caffeine absorption and half life

### Model

Each drink enters the gut over its logged duration. From the gut it is absorbed into the body, and from the body it is eliminated. Sum all drinks.

```
ke = ln(2) / halfLife
dGut/dt  = intakeRate − ka · Gut
dBody/dt = ka · Gut − ke · Body      // Body = "caffeine in body" (mg)
```

Simulate in 1-min steps. Report the bedtime value at the start of the bedtime range.

### Level reset

The user can reset the caffeine level (Settings). At the reset time, Gut and Body are set to 0 for the drinks already logged; drinks swallowed after it count as usual. A drink logged after the reset counts as usual even if it started before it (the user logged it late, so the reset was not meant to clear it). Drinks before it stay in the log and still count in daily totals.

### Defaults

| Parameter                   | Value            | Note                                                                          |
| --------------------------- | ---------------- | ----------------------------------------------------------------------------- |
| Absorbed fraction           | 99%              | Fully absorbed within ~45 min, peak at 15–120 min                             |
| ka                          | 6 /h             | Gives a peak at ~40 min                                                       |
| Half-life                   | 5 h              | Normal range 1.5–9.5 h. Let the user choose Fast 3 h / Typical 5 h / Slow 8 h |
| Smoker                      | half-life × 0.65 |                                                                               |
| Estrogen birth-control pill | half-life × 1.5  |                                                                               |
| Pregnancy                   | up to 15 h       | User sets it                                                                  |

Check: 150 mg at 15:00 with a 5 h half-life leaves ≈ 50 mg at 23:00.

### Sleep threshold

- Default 60 mg at bedtime

### Daily limits

- Adults: 400 mg/day, and 200 mg per single dose.

## 3. Caffeine per drink

Priority: a value the brand publishes > a custom drink the user saved > these defaults.

### 3a. Home brewing

    mg = grams_of_coffee * yield[method] * species_factor * decaf_factor * fraction_drunk

- `grams_of_coffee` = dry ground coffee.
- `fraction_drunk` = 1 by default. Ask for it for every method except espresso, lungo and ristretto (any of them can be a shared brew): ml drunk ÷ brew water, a plain ratio that ignores the water the grounds keep.

| Method                | Default | Data                                                                                  |
| --------------------- | ------- | ------------------------------------------------------------------------------------- |
| V60 / pour-over       | 9.5     | 10.2 (Angeloni 2019); ≈9.4 (Hoffmann: 18 g / 300 ml → 170 mg)                         |
| Drip / filter machine | 10      | ≈8.4 (Ludwig 2012), ≈12.8 (Caporaso 2014) [derived from reported concentrations]      |
| AeroPress             | 10      | 10.1 (Angeloni)                                                                       |
| French press          | 8.2     | 6.9 (Angeloni) vs ≈8–11 (Rao 2020) [derived]; the studies disagree                    |
| Cold brew             | 9.7     | 9.7 (Angeloni: 25 g / 250 ml, ≈4.7 h)                                                 |
| Moka pot              | 10      | 10.2 (Angeloni)                                                                       |
| Espresso (≈1:2)       | 8       | ≈8.7 (Angeloni), ≈8.5–8.8 (Ludwig 2014: 65–68% of 13 mg/g), ≈6.1 (Hoffmann) [derived] |
| Lungo (≈1:2.5+)       | 10      | ≈11 (Ludwig 2014: 84–88% recovered with more water) [derived]                         |
| Ristretto (≈1:1)      | 5       | Low confidence: 4.1 (Angeloni) to ≈8.5 (Ludwig 2014)                                  |

- Species factor: arabica 1.0; robusta 1.6 (studies show 1.4–1.8x, up to about 2x).
  Blends: 1 + 0.6 \* robusta_share.
- Decaf factor: 0.03 [derived; measured decaf servings are about 1–4 mg].
- Sanity cap: roasted arabica holds about 12–13 mg/g (green beans 0.9–1.5% caffeine).
  Never estimate above 13 mg/g for arabica or about 26 mg/g for robusta.
- Don't adjust for brew time: caffeine dissolves early
- Ignore roast level when the coffee is weighed.
- Measuring by scoop: ask for grams. Fallback: 1 level tablespoon ≈ 5 g [derived approximation].
- Show each estimate with a ±25% band (bean variation dominates).

### 3b. Serving defaults (cafés, instant coffee, capsules)

| Drink                                                        | Serving | Default mg                  | Notes                                                                                    |
| ------------------------------------------------------------ | ------- | --------------------------- | ---------------------------------------------------------------------------------------- |
| Brewed / drip coffee                                         | 237 ml  | 96                          | ≈0.4 mg/ml; scale by volume. Coffee chains are often much stronger, so prefer brand data |
| Filter coffee (EU reference)                                 | 200 ml  | 90                          | EFSA                                                                                     |
| Espresso, single                                             | 30 ml   | 63                          | Café shots measured 25–214 mg (mean 106) in one survey and 51–322 mg in another          |
| Espresso, double                                             | 60 ml   | 126                         | EFSA's reference value is 80 mg per 60 ml                                                |
| Latte, cappuccino, flat white, cortado, americano            | n shots | n x espresso                | Milk and water add no caffeine                                                           |
| Instant coffee                                               | 237 ml  | 62                          | Or ≈30 mg per g of powder (measured 24–48 mg/g) [derived]                                |
| Brewed decaf                                                 | 237 ml  | 2                           | Coffee-shop decaf measured 0–14 mg per 16 oz                                             |
| Decaf espresso                                               | 30 ml   | 1                           |                                                                                          |
| Nespresso Original espresso                                  | 40 ml   | 60                          | Range 50–130; high-robusta blends (e.g. Kazaar) ≈120                                     |
| Nespresso Original lungo                                     | 110 ml  | 80                          | Range 70–110                                                                             |
| Nespresso Original decaf                                     | pod     | 3                           | Range 2–4                                                                                |
| Nespresso Vertuo espresso / double / gran lungo / mug / alto | pod     | 105 / 145 / 160 / 165 / 180 | Ranges 60–150 / 130–160 / 120–200 / 130–200 / 160–200 [defaults = midpoints]             |
| Nespresso Vertuo decaf                                       | pod     | 8                           | Range 4–12                                                                               |
| Bought cold brew                                             | label   | —                           | Use the label; lab cold brew ≈1.25 mg/ml                                                 |

### 3c. Other sources

Coming later (tea, energy drinks, etc)

## 4. Sources and Disclaimers to show in the app

### Disclaimers

- Amounts are estimates, not exact results. Beans, recipes and café servings vary widely, and so does the personal caffeine absorption and sensitivity depending on many life factors.
- Not medical advice. Anyone taking medication, pregnant, or with liver disease should ask a clinician.

### Sources

- IOM 2001, Pharmacology of Caffeine: https://www.ncbi.nlm.nih.gov/books/NBK223808/
- Abernethy & Todd 1985 (birth-control pill): https://doi.org/10.1007/BF00544361
- Smoking and CYP1A2, 2011: https://pubmed.ncbi.nlm.nih.gov/21593735/
- Gardiner 2023, meta-analysis: https://doi.org/10.1016/j.smrv.2023.101764
- Gardiner 2025, dose and timing trial: https://doi.org/10.1093/sleep/zsae230
- EFSA 2015, safety of caffeine: https://efsa.europa.eu/en/efsajournal/pub/4102
