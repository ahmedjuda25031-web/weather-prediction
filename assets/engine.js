// Runs the exported scikit-learn pipeline (median imputer -> StandardScaler -> One-Hot -> Random Forest) in the browser.
(function (root) {
  function transform(M, input) {
    const x = M.num_features.map((name, i) => {
      let v = input[name];
      if (v === null || v === undefined || v === '' || Number.isNaN(+v)) v = M.medians[i];
      return (+v - M.mean[i]) / M.scale[i];
    });
    const gov = M.categories.includes(input.Governorate) ? input.Governorate : M.cat_mode;
    M.categories.forEach(c => x.push(c === gov ? 1 : 0));
    return x;
  }
  function treeProba(t, x) {
    let n = 0;
    // scikit-learn compares float32 features against thresholds
    while (t.l[n] !== -1) n = Math.fround(x[t.f[n]]) <= t.t[n] ? t.l[n] : t.r[n];
    return t.v[n];
  }
  function predictProba(M, input) {
    const x = transform(M, input);
    let s = 0;
    for (const t of M.trees) s += treeProba(t, x);
    return s / M.trees.length;
  }
  root.DustEngine = { transform, predictProba };
})(typeof window !== 'undefined' ? window : globalThis);
