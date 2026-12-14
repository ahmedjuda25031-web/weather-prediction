# 🌪️ Track 1: Predicting Dust Storms & Vegetation Loss in Iraq

**Data & AI Hackathon — College of AI, University of Baghdad** · Binary classification (`Dust_Storm`: 0 = normal, 1 = dust storm)

## 🌐 Live website (Bonus front-end): **DustSense Iraq**

👉 **https://ahmedjuda25031-web.github.io/weather-prediction/**

An interactive web app where you set the governorate, month, temperature, humidity, wind, pressure, NDVI and PM10. It then shows the **dust-storm probability live**, with safety advice, the model insights and the EDA charts. It runs the **exact Random Forest trained in the notebook**: the last notebook cell exports the fitted imputer, scaler, one-hot categories and all 400 trees to `assets/model.js`, and `assets/engine.js` runs them in the browser. We checked it against scikit-learn on all 100 test rows: max probability difference 1e-9, 0 class mismatches. No server is needed.

## 🏆 Results

| Model (same leak-free pipeline, 5-fold Stratified CV) | Accuracy | F1-Score |
|---|---|---|
| **Random Forest (final model)** | **98.8 % ± 0.4** | **0.991 ± 0.003** |
| Logistic Regression | 98.2 % | 0.986 |
| KNN (k = 7) | 97.2 % | 0.977 |

The 80/20 stratified hold-out validation split for Random Forest scored Accuracy 1.00 and F1 1.00 on 100 rows.

## 📁 Files

| File | Content |
|---|---|
| `dust_storm_prediction.ipynb` | Full notebook (executed, with outputs): cleaning → EDA → encoding/scaling → modelling → submission |
| `submission_track1.csv` | Final predictions for `iraq_dust_test.csv`: `Record_ID`, `Dust_Storm` (100 rows) |
| `index.html` + `assets/` | **Bonus** website (GitHub Pages): live predictor running the exported model (`model.js`, `engine.js`, `app.js`, `style.css`) |
| `TESTING.md` | Website test report: 5 real records, website vs Python model vs true labels (5/5 pass) |
| `figures/` | Histograms, correlation heatmap, confusion matrix, feature importance |
| `iraq_dust_train.csv`, `iraq_dust_test.csv` | Original data · `iraq_dust_train_clean.csv` = cleaned training data |

## 🧹 Cleaning methodology

1. **Governorate names unified.** We trimmed spaces, lower-cased, turned `_` into a space and mapped the Arabic names (`بغداد`, `نينوى`, `الأنبار`, `البصرة`, `ذي قار`) to English. This turned 24 raw spellings into the 5 clean classes: Baghdad, Anbar, Basra, Nineveh, Dhi Qar.
2. **Duplicates.** We removed 12 exact duplicate rows from train (512 → 500). Test rows are all kept, because each one needs a prediction.
3. **Impossible values (outliers) set to NaN** using physical limits:
   - Temperature −10…60 °C, which removes 210, 145 and −45
   - Humidity 0…100 %, which removes 185, 250 and −10
   - Wind 0…150 km/h, which removes 480, 620 and −15
   - Pressure 950…1050 hPa, NDVI 0…1, PM10 ≥ 0
4. **Missing values.** We used median imputation (most-frequent for Governorate) **inside the scikit-learn Pipeline**. The imputer is fitted only on each training fold, so there is **no data leakage**.
5. **Features.** `Record_ID` is not used. `Date` is used only to make a `Month` (seasonality) feature.

## 📊 EDA

| Histograms of every column | Correlation heatmap |
|---|---|
| ![](figures/histograms.png) | ![](figures/heatmap.png) |

**Key insights:**
- **PM10** is the strongest driver of dust storms (correlation r = 0.83).
- Next come **wind speed** (r = 0.56), low **humidity** (r = −0.46) and low **NDVI** (r = −0.44): bare land with no vegetation means more dust.
- The desert governorates **Anbar** and **Dhi Qar** have the most storms. The greener north (**Nineveh**) has the fewest.

## ⚙️ Encoding, scaling & model

- **Preprocessing:** `ColumnTransformer` with numeric columns → median imputer → `StandardScaler`, and `Governorate` → `OneHotEncoder`.
- **Model:** `RandomForestClassifier(n_estimators=400, min_samples_leaf=2, class_weight='balanced', random_state=42)`.
- **Validation:** 5-fold `StratifiedKFold` cross-validation, plus an 80/20 stratified train/validation split. We report Accuracy, F1, the classification report and the confusion matrix.
- **Final model:** refit on all cleaned training data, then used to predict the test set → `submission_track1.csv`.

![](figures/feature_importance.png) ![](figures/confusion_matrix.png)

## ▶️ How to run

```bash
pip install pandas numpy scikit-learn matplotlib seaborn joblib
jupyter notebook dust_storm_prediction.ipynb   # or open in Google Colab; re-exports assets/model.js
python -m http.server 8000                     # then open http://localhost:8000 to use the website locally
```

## 🌍 Impact (SDG 3, 11, 13, 15)

Early dust-storm warnings help Iraq protect public health (asthma and respiratory illness), transport (road and airport visibility) and agriculture. The NDVI link shows that **restoring vegetation is a direct defence against dust**.
