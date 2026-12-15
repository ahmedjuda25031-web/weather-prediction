const M = window.DUST_MODEL;
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const SLIDERS = [
  {id:'Temperature_C', label:'Temperature', unit:'°C', min:-10, max:60, step:0.1, v:38},
  {id:'Humidity_Pct', label:'Humidity', unit:'%', min:0, max:100, step:0.1, v:30},
  {id:'Wind_Speed_kmh', label:'Wind speed', unit:'km/h', min:0, max:80, step:0.1, v:18},
  {id:'Pressure_hPa', label:'Pressure', unit:'hPa', min:980, max:1030, step:0.1, v:1008},
  {id:'NDVI_Index', label:'Vegetation (NDVI)', unit:'', min:0, max:1, step:0.001, v:0.3, hint:'0 = bare land · 1 = dense vegetation'},
  {id:'PM10_ug_m3', label:'PM10 particles', unit:'µg/m³', min:0, max:1200, step:0.1, v:200, hint:'airborne dust concentration'},
];
const PRESETS = [
  {name:'🏜️ Anbar summer storm', gov:'Anbar', Month:7, Temperature_C:47, Humidity_Pct:12, Wind_Speed_kmh:38, Pressure_hPa:1003, NDVI_Index:0.05, PM10_ug_m3:950},
  {name:'🌿 Nineveh spring day', gov:'Nineveh', Month:3, Temperature_C:24, Humidity_Pct:38, Wind_Speed_kmh:12, Pressure_hPa:1012, NDVI_Index:0.42, PM10_ug_m3:110},
  {name:'🏙️ Baghdad windy afternoon', gov:'Baghdad', Month:5, Temperature_C:39, Humidity_Pct:20, Wind_Speed_kmh:34, Pressure_hPa:1005, NDVI_Index:0.22, PM10_ug_m3:520},
  {name:'🌊 Basra humid evening', gov:'Basra', Month:8, Temperature_C:42, Humidity_Pct:45, Wind_Speed_kmh:15, Pressure_hPa:1007, NDVI_Index:0.25, PM10_ug_m3:180},
];
const state = {Governorate:'Baghdad'};
const $ = id => document.getElementById(id);

// ---- build inputs ----
M.categories.forEach(g => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.textContent = g; b.dataset.g = g;
  b.onclick = () => { state.Governorate = g; update(); };
  $('gov').appendChild(b);
});
SLIDERS.forEach(s => {
  $('sliders').insertAdjacentHTML('beforeend',
    `<div class="field"><div class="row"><label for="${s.id}">${s.label}</label><output id="${s.id}-out"></output></div>
     <input type="range" id="${s.id}" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.v}">
     ${s.hint ? `<div class="hint">${s.hint}</div>` : ''}</div>`);
});
document.querySelectorAll('input[type=range]').forEach(el => el.addEventListener('input', update));
PRESETS.forEach(p => {
  const b = document.createElement('button');
  b.textContent = p.name;
  b.onclick = () => {
    state.Governorate = p.gov;
    ['Month', ...SLIDERS.map(s => s.id)].forEach(k => $(k).value = p[k]);
    update();
  };
  $('presets').appendChild(b);
});

// ---- predict ----
function update() {
  const input = {Governorate: state.Governorate, Month: +$('Month').value};
  SLIDERS.forEach(s => input[s.id] = +$(s.id).value);
  document.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.g === state.Governorate));
  document.querySelectorAll('input[type=range]').forEach(el => el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%'));
  $('Month-out').textContent = MONTHS[input.Month - 1];
  SLIDERS.forEach(s => $(s.id + '-out').textContent = `${input[s.id]}${s.unit ? ' ' + s.unit : ''}`);

  const p = DustEngine.predictProba(M, input);
  const storm = p >= 0.5;
  $('prob').textContent = Math.round(p * 100) + '%';
  $('gbar').style.strokeDashoffset = 540.4 * (1 - p);
  window.__dustP = p; dispatchEvent(new CustomEvent('dust:prob', {detail: p}));
  $('live-chip').classList.toggle('storm', storm);
  $('live-text').textContent = `Live model: ${Math.round(p * 100)}% storm risk in ${input.Governorate}`;
  $('result').className = 'card result ' + (storm ? 'storm' : 'calm');
  const v = $('verdict');
  v.className = 'verdict ' + (storm ? 'storm' : 'calm');
  v.innerHTML = storm ? 'Dust storm expected <span class="ar" lang="ar">موجة غبار متوقعة</span>' : 'Normal, stable conditions <span class="ar" lang="ar">جو مستقر</span>';

  const tips = storm ? [
    '😷 Wear an N95 mask outdoors; asthma patients should stay inside.',
    '🚗 Low visibility: reduce speed and avoid highway travel.',
    '🏠 Close windows and doors; seal gaps with damp cloth.',
    '🌾 Farmers: cover crops and delay irrigation and spraying.',
  ] : [
    '🌤️ Outdoor activity is fine.',
    input.Temperature_C >= 45 ? '🥵 Extreme heat: avoid the sun between 11:00 and 16:00 and drink water.' : '💧 Stay hydrated as usual.',
    input.NDVI_Index < 0.15 ? '🌱 Low vegetation here raises long-term dust risk; tree belts help.' : '🌳 Vegetation cover is helping keep dust down.',
  ];
  if (storm && input.PM10_ug_m3 > 600) tips.unshift(`🌫️ PM10 is ${input.PM10_ug_m3} µg/m³, about ${Math.round(input.PM10_ug_m3 / 45)}× the WHO daily guideline (45).`);
  $('advice').innerHTML = tips.map(t => `<li>${t}</li>`).join('');
}

// ---- insights ----
function bars(el, entries, fmt) {
  const max = Math.max(...entries.map(e => e[1]));
  el.innerHTML = entries.map(([k, v]) => `<div class="bar-row"><div class="lab"><span>${k}</span><span>${fmt(v)}</span></div><div class="b"><i data-w="${v / max * 100}"></i></div></div>`).join('');
}
const m = M.metrics;
bars($('imp'), Object.entries(m.importance).slice(0, 8).map(([k, v]) => [k.replace('Governorate_', 'Gov: ').replace(/_/g, ' '), v]), v => (v * 100).toFixed(1) + '%');
bars($('govrate'), Object.entries(m.storm_rate_by_gov).sort((a, b) => b[1] - a[1]), v => Math.round(v * 100) + '%');
$('cmp').innerHTML = '<tr><th>Model</th><th>Accuracy</th><th>F1</th></tr>' +
  m.models.map((r, i) => `<tr class="${i === 0 ? 'best' : ''}"><td>${r.Model}</td><td>${(r['CV Accuracy'] * 100).toFixed(1)}%</td><td>${r['CV F1'].toFixed(3)}</td></tr>`).join('');

// ---- reveal sections once + animate bars
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  e.target.querySelectorAll('[data-w]').forEach(i => i.style.width = i.dataset.w + '%');
  io.unobserve(e.target);
}), {threshold: .12});
document.querySelectorAll('main section').forEach(el => { el.classList.add('reveal'); io.observe(el); });

// ---- hero numbers count up once on load
document.querySelectorAll('[data-count]').forEach(el => {
  const end = +el.dataset.count, dec = +(el.dataset.dec || (end % 1 ? 1 : 0)), suf = el.dataset.suffix || '';
  const t0 = performance.now() + 1100, dur = 1400;
  (function step(now) {
    const k = Math.min(1, Math.max(0, (now - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
    el.textContent = (end * e).toFixed(dec) + suf;
    if (k < 1) requestAnimationFrame(step);
  })(performance.now());
});
update();
