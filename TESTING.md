# 🧪 Website testing report

**What we tested:** the live website (https://ahmedjuda25031-web.github.io/weather-prediction/), driven through its real inputs: governorate buttons, then the month and 6 sliders.

**Data:** 5 **real records** from the provided CSV files, not made-up values. We chose them to cover hard cases:
- a storm in the green north
- PM10 values close to the decision boundary
- a storm despite high vegetation
- extreme heat

**Compared against:**
1. the Python model from `dust_storm_prediction.ipynb` (scikit-learn), and
2. the true label (training records) or our `submission_track1.csv` (test records).

For the labelled records we also report the **out-of-fold probability**. That is the prediction from 5-fold CV when the record was *not* in the training fold, so it is a fair estimate on unseen data.

| # | Record | Why this case | Website shows | Python model | Out-of-fold (unseen) | Expected | Result |
|---|---|---|---|---|---|---|---|
| 1 | IRQ-1271 · Nineveh · Oct · 26.6 °C · wind 40.1 · NDVI 0.357 · PM10 1094.5 | Storm in the greenest governorate (rare) | **86 %**, ⚠️ storm | 0.8696 | 0.790 | 1 (true label) | ✅ Pass |
| 2 | IRQ-1343 · Baghdad · Oct · 36.3 °C · wind 21.0 · NDVI 0.353 · PM10 280.8 | Moderate PM10, close to the boundary | **0 %**, ✅ normal | 0.0044 | 0.015 | 0 (true label) | ✅ Pass |
| 3 | IRQ-1190 · Baghdad · Mar · 39.3 °C · wind 41.0 · NDVI 0.418 · PM10 325.1 | Storm despite high vegetation | **91 %**, ⚠️ storm | 0.9106 | 0.777 | 1 (true label) | ✅ Pass |
| 4 | IRQ-1502 · Basra · Apr · 54.9 °C · hum 37.8 · NDVI 0.19 · PM10 428.8 | Extreme heat (test set) | **92 %**, ⚠️ storm | 0.9254 | — | 1 (submission) | ✅ Pass |
| 5 | IRQ-1547 · Baghdad · Apr · 38.7 °C · NDVI 0.37 · PM10 757.5 | High PM10 (test set) | **93 %**, ⚠️ storm | 0.9356 | — | 1 (submission) | ✅ Pass |

**Result: 5 / 5 passed.**
- All 3 labelled records are correctly classified, including on the out-of-fold check.
- The 2 test records match `submission_track1.csv`.

## Findings

- **The website and the notebook agree.** Given the exact record values, the browser engine returns the same probability as scikit-learn to 4 decimals in all 5 cases. Across all 100 test rows the largest difference is 1.35 × 10⁻⁹, with 0 class mismatches.
- **Slider rounding (found and fixed).** In this test the sliders snapped to coarse steps: 0.5 for temperature, humidity, wind and pressure; 0.01 for NDVI; 5 for PM10. That moved the probability by at most 0.54 percentage points (record 1: 86.96 % → 86.42 %) and never changed the class. **Fix:** the sliders now use the data's own precision (0.1, and 0.001 for NDVI), so every record in the CSV files can be entered exactly.
- **Limitation.** The sliders cannot enter a *missing* value, or values outside their range such as wind above 80 km/h. The notebook pipeline handles both: missing values get median imputation, and impossible values are treated as missing.
