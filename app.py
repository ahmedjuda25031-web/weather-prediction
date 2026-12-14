"""Bonus front-end: interactive dust-storm predictor.  Run:  streamlit run app.py"""
import joblib, pandas as pd, streamlit as st

st.set_page_config(page_title="Iraq Dust Storm Predictor", page_icon="🌪️")
model = joblib.load("dust_model.joblib")

st.title("🌪️ Iraq Dust Storm Predictor")
st.caption("Random Forest · 5-fold CV accuracy 98.8 % · F1 0.991 — Data & AI Hackathon, Track 1")

c1, c2 = st.columns(2)
gov = c1.selectbox("Governorate", ["Baghdad", "Anbar", "Basra", "Nineveh", "Dhi Qar"])
month = c2.slider("Month", 1, 12, 6)
temp = c1.slider("Temperature (°C)", -10.0, 60.0, 40.0)
hum = c2.slider("Humidity (%)", 0.0, 100.0, 25.0)
wind = c1.slider("Wind speed (km/h)", 0.0, 80.0, 25.0)
pres = c2.slider("Pressure (hPa)", 980.0, 1030.0, 1006.0)
ndvi = c1.slider("NDVI (vegetation 0–1)", 0.0, 1.0, 0.2)
pm10 = c2.slider("PM10 (µg/m³)", 0.0, 1200.0, 400.0)

x = pd.DataFrame([{"Temperature_C": temp, "Humidity_Pct": hum, "Wind_Speed_kmh": wind, "Pressure_hPa": pres,
                   "NDVI_Index": ndvi, "PM10_ug_m3": pm10, "Month": month, "Governorate": gov}])
p = model.predict_proba(x)[0, 1]
st.metric("Dust-storm probability", f"{p:.0%}")
if p >= 0.5:
    st.error("⚠️ Dust storm expected — stay indoors, wear an N95 mask, drive carefully.")
else:
    st.success("✅ Normal / stable conditions expected.")

st.subheader("Model insights")
st.image("figures/feature_importance.png")
st.image("figures/heatmap.png")
