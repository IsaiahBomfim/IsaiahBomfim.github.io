/* M340i Deal Checker: the price model, the form on m340i-deal-checker.html and the
   hover readout on the home page chart.
   After a model refresh, update MODEL here and the chart, table and example in index.html. */
(() => {
  // Linear regression on log(price), fit on 213 listings:
  // log(price) = intercept + miles_10k*(miles/10,000) + year_c*(year-2021) + is_xdrive*xDrive + n_options*options
  const MODEL = {
    intercept: 10.881947457961928,
    miles_10k: -0.05536113,
    year_c: 0.02902555,
    is_xdrive: 0.04566597,
    n_options: 0.00018023,
    mae_dollars: 2356 // cross-validated mean absolute error
  };
  const estimate = (year, miles, xdrive, options) => Math.exp(MODEL.intercept
    + MODEL.miles_10k * miles / 10000 + MODEL.year_c * (year - 2021)
    + MODEL.is_xdrive * xdrive + MODEL.n_options * options);
  const usd = n => '$' + Math.round(n).toLocaleString('en-US');

  /* ---- the tool ---- */
  const form = document.getElementById('deal-form');
  if (form) {
    const out = document.getElementById('deal-result');
    const verdict = pct =>
      pct <= -12 ? ['Excellent deal', 'v1'] : pct <= -6 ? ['Good deal', 'v2'] :
      pct < 6 ? ['Fair price', 'v3'] : pct < 12 ? ['Priced a bit high', 'v4'] : ['Overpriced', 'v5'];
    const check = () => {
      const f = new FormData(form);
      const price = estimate(+f.get('year'), +f.get('miles'), +f.get('xdrive'), +f.get('options'));
      const asking = +f.get('asking');
      const rows = [['Model estimate', usd(price)],
        ['Likely fair range', `${usd(price - MODEL.mae_dollars)} to ${usd(price + MODEL.mae_dollars)}`]];
      let title = usd(price), kind = 'v0';
      if (asking > 0) {
        const gap = asking - price, pct = gap / price * 100;
        [title, kind] = verdict(pct);
        rows.unshift(['Asking price', usd(asking)]);
        rows.push(['Difference', `${usd(Math.abs(gap))} ${gap < 0 ? 'under' : 'over'} (${Math.abs(pct).toFixed(1)}%)`]);
      }
      const h = document.createElement('h2');
      h.className = kind;
      h.textContent = title;
      const dl = document.createElement('dl');
      rows.forEach(([k, v]) => {
        const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = k; dd.textContent = v;
        row.append(dt, dd); dl.append(row);
      });
      out.replaceChildren(h, dl);
    };
    form.addEventListener('submit', e => { e.preventDefault(); check(); });
    check();
  }

  /* ---- hover readout on the chart ---- */
  const plot = document.querySelector('[data-price-plot]');
  if (plot) {
    const MIN = 10000, MAX = 90000, LOW = 30000, HIGH = 60000;   // the chart's axes
    const mark = document.createElement('div');
    mark.className = 'cross';
    mark.hidden = true;
    mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = '<i></i><p><b></b><span></span></p>';
    plot.append(mark);
    const show = e => {
      const r = plot.getBoundingClientRect();
      const at = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const miles = Math.round((MIN + at * (MAX - MIN)) / 1000) * 1000;
      const price = estimate(2021, miles, 1, 5);
      const x = (miles - MIN) / (MAX - MIN);
      mark.hidden = false;
      mark.classList.toggle('flip', x > .5);
      mark.style.left = x * 100 + '%';
      mark.style.setProperty('--y', (HIGH - price) / (HIGH - LOW) * 100 + '%');
      mark.querySelector('b').textContent = usd(price);
      mark.querySelector('span').textContent = miles.toLocaleString('en-US') + ' miles';
    };
    plot.addEventListener('pointermove', show);
    plot.addEventListener('pointerdown', show);
    plot.addEventListener('pointerleave', () => { mark.hidden = true; });
  }
})();
