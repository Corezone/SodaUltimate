// SodaStream Card für Home Assistant – alles auf einen Blick
// (CO2-Zylinder, Liter heute/Woche, letzte Füllung, Größen- und Kohlensäure-Statistik)
// https://github.com/Corezone/sodastream-card · MIT-Lizenz
// Nutzung: type: custom:sodastream-card  (alle Entitäten per Optionen änderbar, siehe README)
const SODASTREAM_CARD_VERSION = '1.0.0';
console.info(`%c SODASTREAM-CARD %c v${SODASTREAM_CARD_VERSION} `, 'color:#fff;background:#0E8C80;font-weight:600', 'color:#0E8C80;background:#E3EFEC');
class SodastreamCard extends HTMLElement {
  setConfig(config) {
    this._cfg = Object.assign({
      zylinder: 'sensor.sodastream_zylinder',
      seit_wechsel: 'counter.sodastream_seit_zylinderwechsel',
      wechsel_am: 'input_datetime.sodastream_zylinder_getauscht_am',
      wechsel_knopf: 'input_button.sodastream_zylinder_getauscht',
      portionen_max: 240,
      heute: 'sensor.sodastream_liter_heute',
      fuellungen_heute: 'sensor.sodastream_fullungen_heute',
      woche: 'sensor.sodastream_liter_woche',
      gesamt: 'sensor.sodastream_liter_gesamt',
      letzte: 'input_text.sodastream_letzter_vorgang',
      letzte_zeit: 'input_datetime.sodastream_letzte_fullung',
      s: 'counter.sodastream_s_250_ml', m: 'counter.sodastream_m_500_ml', l: 'counter.sodastream_l_750_ml',
      ohne: 'counter.sodastream_ohne_kohlensaure', wenig: 'counter.sodastream_low',
      mittel: 'counter.sodastream_middle', stark: 'counter.sodastream_high',
      dashboard: '/dashboard-sodastream/sodastream'
    }, config || {});
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
  }

  getCardSize() { return 4; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: 'auto' }; }

  set hass(hass) {
    this._hass = hass;
    const c = this._cfg;
    const ids = Object.values(c).filter(v => typeof v === 'string' && v.includes('.'));
    const sig = ids.map(id => (hass.states[id] || {}).state).join('|') + '|' + Math.floor(Date.now() / 60000);
    if (sig === this._sig) return;
    this._sig = sig;
    this._render();
  }

  _st(id) { const s = this._hass.states[id]; return s ? s.state : undefined; }
  _num(id) { const v = parseFloat(this._st(id)); return isNaN(v) ? 0 : v; }
  _fmt(v, d = 1) { return Number(v).toFixed(d).replace('.', ','); }

  _render() {
    const c = this._cfg, h = this._hass;
    const pct = Math.max(0, Math.min(100, this._num(c.zylinder)));
    const n = this._num(c.seit_wechsel);
    const rest = Math.max(0, c.portionen_max - n);

    // Zylinder: Tage seit Wechsel + Prognose
    const wechsel = new Date(String(this._st(c.wechsel_am) || '').replace(' ', 'T'));
    const tage = isNaN(wechsel) ? null : Math.max((Date.now() - wechsel) / 86400000, 1);
    const proTag = tage ? n / tage : 0;
    let leer = 'Prognose folgt';
    if (proTag > 0) {
      const d = new Date(Date.now() + rest / proTag * 86400000);
      leer = 'leer ca. ' + d.toLocaleDateString('de-AT', { day: '2-digit', month: '2-digit' });
    }
    const farbe = pct < 10 ? 'var(--error-color, #db4437)' : pct < 30 ? 'var(--warning-color, #ffa600)' : '#0E8C80';

    // Letzte Füllung
    const lz = new Date(String(this._st(c.letzte_zeit) || '').replace(' ', 'T'));
    const frisch = !isNaN(lz) && (Date.now() - lz) < 5 * 60000;
    const letzte = this._st(c.letzte) || '–';

    // Heute / Woche
    const heute = this._num(c.heute), woche = this._num(c.woche), gesamt = this._num(c.gesamt);
    const fh = Math.round(this._num(c.fuellungen_heute));
    const wt = (new Date().getDay() + 6) % 7 + 1;   // Mo = 1 … So = 7

    // Verteilungen
    const bar = (teile) => {
      const sum = teile.reduce((a, t) => a + t.v, 0);
      if (!sum) return '<div class="bar leer">noch keine Daten</div>';
      return '<div class="bar">' + teile.filter(t => t.v > 0).map(t =>
        `<span style="flex:${t.v};background:${t.c}" title="${t.n}: ${t.v}">${t.v / sum > 0.12 ? t.n + ' ' + t.v : ''}</span>`).join('') + '</div>';
    };
    const groessen = bar([
      { n: 'S', v: this._num(c.s), c: '#5FB3AA' },
      { n: 'M', v: this._num(c.m), c: '#0E8C80' },
      { n: 'L', v: this._num(c.l), c: '#0B5F57' }]);
    const co2 = bar([
      { n: 'ohne', v: this._num(c.ohne), c: '#8A939A' },
      { n: 'wenig', v: this._num(c.wenig), c: '#7FC4E8' },
      { n: 'mittel', v: this._num(c.mittel), c: '#3D8FD1' },
      { n: 'stark', v: this._num(c.stark), c: '#1E5AA8' }]);

    // Blasen im Zylinder
    const blasen = Array.from({ length: 7 }, (_, i) =>
      `<circle class="b" cx="${22 + (i * 13) % 30}" cy="150" r="${2 + (i % 3)}" style="animation-delay:${(i * 0.45).toFixed(2)}s"/>`).join('');
    const fuellY = 34 + (1 - pct / 100) * 124;

    this.shadowRoot.innerHTML = `
      <style>
        ha-card { padding: 16px; display: flex; flex-direction: column; gap: 14px; overflow: hidden; }
        .kopf { display: flex; align-items: center; gap: 12px; cursor: pointer; }
        .icon { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center;
                background: rgba(14,140,128,.16); color: #0E8C80; flex: none; position: relative; }
        .icon.frisch { background: rgba(61,143,209,.2); color: #3D8FD1; }
        .icon.frisch::after { content: ''; position: absolute; inset: -4px; border-radius: 50%;
                border: 2px solid #3D8FD1; animation: puls 1.6s ease-out infinite; }
        @keyframes puls { from { opacity: .9; transform: scale(.9); } to { opacity: 0; transform: scale(1.3); } }
        .titel { font-weight: 600; font-size: 15px; }
        .sub { font-size: 12.5px; color: var(--secondary-text-color); margin-top: 2px; }
        .haupt { display: grid; grid-template-columns: 96px 1fr; gap: 16px; align-items: center; }
        svg.zyl { width: 96px; height: 170px; }
        .b { fill: rgba(255,255,255,.55); animation: auf 3.2s linear infinite; }
        @keyframes auf { from { transform: translateY(0); opacity: 0; } 15% { opacity: 1; } to { transform: translateY(-110px); opacity: 0; } }
        .zahl { font-size: 34px; font-weight: 600; line-height: 1; }
        .zahl small { font-size: 15px; font-weight: 500; color: var(--secondary-text-color); margin-left: 4px; }
        .zeile { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
        .chip { font-size: 12px; padding: 5px 10px; border-radius: 999px; background: var(--secondary-background-color, rgba(127,127,127,.12));
                display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
        .chip ha-icon { --mdc-icon-size: 15px; }
        .label { font-size: 11.5px; color: var(--secondary-text-color); margin: 0 0 5px 2px; }
        .bar { display: flex; height: 22px; border-radius: 11px; overflow: hidden; gap: 2px; font-size: 11px; color: #fff; }
        .bar span { display: grid; place-items: center; min-width: 6px; white-space: nowrap; }
        .bar.leer { background: var(--secondary-background-color, rgba(127,127,127,.12)); color: var(--secondary-text-color); place-items: center; display: grid; }
        .knopf { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 10px; border-radius: 12px;
                 border: 1px solid var(--divider-color, rgba(127,127,127,.25)); cursor: pointer; font-size: 13px; color: var(--primary-text-color); }
        .knopf:hover { background: rgba(14,140,128,.1); }
      </style>
      <ha-card>
        <div class="kopf" id="kopf">
          <div class="icon ${frisch ? 'frisch' : ''}"><ha-icon icon="${frisch ? 'mdi:cup-water' : 'mdi:bottle-soda-classic-outline'}"></ha-icon></div>
          <div>
            <div class="titel">SodaStream</div>
            <div class="sub">${frisch ? 'Gerade gesprudelt: ' : 'Zuletzt: '}${letzte}</div>
          </div>
        </div>

        <div class="haupt">
          <svg class="zyl" viewBox="0 0 70 170">
            <defs><clipPath id="k"><rect x="9" y="30" width="52" height="132" rx="16"/></clipPath></defs>
            <rect x="26" y="4" width="18" height="14" rx="3" fill="var(--secondary-text-color)" opacity=".55"/>
            <rect x="20" y="16" width="30" height="16" rx="6" fill="var(--secondary-text-color)" opacity=".4"/>
            <rect x="9" y="30" width="52" height="132" rx="16" fill="var(--secondary-background-color, rgba(127,127,127,.15))"
                  stroke="var(--divider-color, rgba(127,127,127,.35))" stroke-width="1.5"/>
            <g clip-path="url(#k)">
              <rect x="9" y="${fuellY}" width="52" height="${170 - fuellY}" fill="${farbe}" opacity=".85"/>
              ${pct > 5 ? blasen : ''}
            </g>
            <text x="35" y="102" text-anchor="middle" font-size="17" font-weight="600" fill="var(--primary-text-color)">${Math.round(pct)}%</text>
            <text x="35" y="118" text-anchor="middle" font-size="8.5" fill="var(--primary-text-color)" opacity=".75">CO₂</text>
          </svg>
          <div>
            <div class="zahl">${this._fmt(heute, heute % 1 ? 2 : 0)}<small>l heute</small></div>
            <div class="sub">${fh} ${fh === 1 ? 'Füllung' : 'Füllungen'} · ${this._fmt(woche, 1)} l diese Woche</div>
            <div class="zeile">
              <span class="chip"><ha-icon icon="mdi:chart-line"></ha-icon>Ø ${this._fmt(woche / wt)} l/Tag</span>
              <span class="chip"><ha-icon icon="mdi:flag-checkered"></ha-icon>${leer}</span>
              <span class="chip"><ha-icon icon="mdi:calendar-clock"></ha-icon>${tage ? 'Zylinder seit ' + Math.floor(tage) + ' T.' : 'Zylinder ?'}</span>
              <span class="chip"><ha-icon icon="mdi:water"></ha-icon>${this._fmt(gesamt)} l gesamt</span>
            </div>
          </div>
        </div>

        <div>
          <div class="label">Größe</div>${groessen}
        </div>
        <div>
          <div class="label">Kohlensäure</div>${co2}
        </div>

        <div class="knopf" id="wechsel"><ha-icon icon="mdi:gas-cylinder"></ha-icon>Zylinder getauscht</div>
      </ha-card>`;

    this.shadowRoot.getElementById('kopf').onclick = () => {
      history.pushState(null, '', c.dashboard);
      window.dispatchEvent(new CustomEvent('location-changed'));
    };
    this.shadowRoot.getElementById('wechsel').onclick = () => {
      if (confirm('Neuen CO₂-Zylinder eingesetzt? Der Zähler startet dann wieder bei 0.')) {
        h.callService('input_button', 'press', { entity_id: c.wechsel_knopf });
      }
    };
  }
}
if (!customElements.get('sodastream-card')) customElements.define('sodastream-card', SodastreamCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'sodastream-card', name: 'SodaStream Card', preview: false,
  description: 'CO2-Zylinder, Liter heute, letzte Füllung und Statistik', documentationURL: 'https://github.com/Corezone/sodastream-card' });
