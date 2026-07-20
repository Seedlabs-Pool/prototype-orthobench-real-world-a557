import React, { useMemo, useState } from 'react';

const COLORS = {
  bg: '#f4f7f7',
  card: '#ffffff',
  ink: '#0f2c30',
  sub: '#3f5b5f',
  primary: '#0d6e6e',
  primaryDark: '#094f4f',
  accent: '#e8873a',
  good: '#159a6d',
  warn: '#c9531f',
  line: '#dce6e6',
};

const SP = 8;

const appliances = [
  'Clear aligners',
  'Fixed labial braces',
  'Lingual fixed',
  'Functional (Twin Block)',
  'Removable',
] as const;

const indications = [
  'Class I crowding',
  'Class II div 1',
  'Class III',
  'Anterior open bite',
  'Deep bite',
  'Crossbite',
] as const;

type Appliance = (typeof appliances)[number];
type Indication = (typeof indications)[number];

const applianceBase: Record<Appliance, { success: number; visits: number; months: number }> = {
  'Clear aligners': { success: 82, visits: 14, months: 15 },
  'Fixed labial braces': { success: 91, visits: 18, months: 22 },
  'Lingual fixed': { success: 88, visits: 20, months: 24 },
  'Functional (Twin Block)': { success: 74, visits: 16, months: 20 },
  Removable: { success: 68, visits: 12, months: 14 },
};

const indicationMod: Record<Indication, { success: number; visits: number; months: number }> = {
  'Class I crowding': { success: 3, visits: -1, months: -2 },
  'Class II div 1': { success: -4, visits: 2, months: 3 },
  'Class III': { success: -10, visits: 4, months: 6 },
  'Anterior open bite': { success: -12, visits: 5, months: 7 },
  'Deep bite': { success: -2, visits: 1, months: 1 },
  Crossbite: { success: -1, visits: 1, months: 0 },
};

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function norm(a: Appliance, i: Indication) {
  const b = applianceBase[a];
  const m = indicationMod[i];
  const success = clamp(Math.round(b.success + m.success), 45, 97);
  const visits = clamp(Math.round(b.visits + m.visits), 6, 30);
  const months = clamp(Math.round(b.months + m.months), 8, 34);
  // deterministic pseudo case count
  const seed = (appliances.indexOf(a) + 1) * (indications.indexOf(i) + 3);
  const cases = 300 + (seed * 137) % 2600;
  return { success, visits, months, cases };
}

function percentile(clinic: number, popMean: number, spread: number, higherBetter: boolean) {
  // crude logistic mapping
  const z = (clinic - popMean) / spread;
  const p = 1 / (1 + Math.exp(-1.1 * z));
  const pct = higherBetter ? p : 1 - p;
  return clamp(Math.round(pct * 100), 1, 99);
}

const logoNames = ['Henry Schein One', 'Dentsply Sirona', 'Overjet', 'Planmeca', 'Dental Monitoring'];

function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="10" fill={COLORS.primary} />
      <path d="M11 27 L16 14 L20 24 L24 17 L29 27" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="29" cy="27" r="2.4" fill={COLORS.accent} />
    </svg>
  );
}

function Bar({ label, clinic, pop, max, unit, higherBetter }: { label: string; clinic: number; pop: number; max: number; unit: string; higherBetter: boolean }) {
  const clinicOk = higherBetter ? clinic >= pop : clinic <= pop;
  const clinicColor = clinicOk ? COLORS.good : COLORS.warn;
  return (
    <div style={{ marginBottom: SP * 2 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6, color: COLORS.sub }}>
        <span style={{ fontWeight: 600, color: COLORS.ink }}>{label}</span>
        <span>
          <strong style={{ color: clinicColor }}>{clinic}{unit}</strong> vs {pop}{unit} norm
        </span>
      </div>
      <div style={{ position: 'relative', height: 22, background: '#eef4f4', borderRadius: 6 }}>
        <div style={{ position: 'absolute', left: `${clamp((pop / max) * 100, 0, 100)}%`, top: -3, bottom: -3, width: 2, background: COLORS.primaryDark }} title="Population norm" />
        <div style={{ height: '100%', width: `${clamp((clinic / max) * 100, 0, 100)}%`, background: clinicColor, borderRadius: 6, transition: 'width .3s ease' }} />
      </div>
    </div>
  );
}

export default function App() {
  const [appliance, setAppliance] = useState<Appliance>('Clear aligners');
  const [indication, setIndication] = useState<Indication>('Class II div 1');
  const n = useMemo(() => norm(appliance, indication), [appliance, indication]);

  const [success, setSuccess] = useState(78);
  const [visits, setVisits] = useState(19);
  const [months, setMonths] = useState(18);

  const successPct = percentile(success, n.success, 8, true);
  const visitsPct = percentile(visits, n.visits, 4, false);

  const flags: string[] = [];
  if (success < n.success - 4) flags.push(`Success rate ${n.success - success}pts below the ${appliance} / ${indication} norm.`);
  if (visits > n.visits + 3) flags.push(`Averaging ${visits - n.visits} more visits per case than peers — a chair-time cost signal.`);
  if (months > n.months + 3) flags.push(`Treatment duration runs ${months - n.months} months longer than the benchmark.`);

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '10px 12px', borderRadius: 8, border: `1px solid ${COLORS.line}`,
    fontSize: 15, color: COLORS.ink, background: '#fff', appearance: 'none',
  };

  return (
    <div style={{ background: COLORS.bg, color: COLORS.ink, minHeight: '100vh', fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif', lineHeight: 1.5 }}>
      {/* Header */}
      <header style={{ background: '#fff', borderBottom: `1px solid ${COLORS.line}`, position: 'sticky', top: 0, zIndex: 5 }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', padding: `${SP * 1.5}px ${SP * 2}px`, display: 'flex', alignItems: 'center', gap: SP * 1.5, flexWrap: 'wrap' }}>
          <Logo />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: -0.3 }}>OrthoBench</span>
            <span style={{ fontSize: 12.5, color: COLORS.sub }}>Real-world orthodontic outcomes registry &amp; benchmarking</span>
          </div>
          <nav style={{ marginLeft: 'auto', display: 'flex', gap: SP * 2, fontSize: 14 }}>
            <a href="#explorer" style={{ color: COLORS.sub, textDecoration: 'none', fontWeight: 600 }}>Explorer</a>
            <a href="#equity" style={{ color: COLORS.sub, textDecoration: 'none', fontWeight: 600 }}>Equity</a>
            <a href="#gaps" style={{ color: COLORS.sub, textDecoration: 'none', fontWeight: 600 }}>Evidence</a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section style={{ background: `linear-gradient(160deg, ${COLORS.primaryDark}, ${COLORS.primary})`, color: '#fff' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', padding: `${SP * 7}px ${SP * 2}px ${SP * 6}px` }}>
          <span style={{ display: 'inline-block', background: 'rgba(255,255,255,0.15)', padding: '5px 12px', borderRadius: 999, fontSize: 13, fontWeight: 600, marginBottom: SP * 2 }}>
            Built on a 22,000-case, 5-year population study
          </span>
          <h1 style={{ fontSize: 'clamp(28px, 5vw, 46px)', lineHeight: 1.1, margin: `0 0 ${SP * 2}px`, maxWidth: 720, letterSpacing: -0.5 }}>
            Turn scattered treatment records into a live evidence base for routine care.
          </h1>
          <p style={{ fontSize: 18, maxWidth: 620, margin: `0 0 ${SP * 3}px`, color: '#dff0ef' }}>
            OrthoBench standardizes the fields that matter — appliance, indication, timing, visits, duration and outcome — so clinics and payers can benchmark success rates against population norms.
          </p>
          <div style={{ display: 'flex', gap: SP * 1.5, flexWrap: 'wrap' }}>
            <a href="#explorer" data-cta="benchmark-my-clinic" style={{ background: COLORS.accent, color: '#fff', padding: '14px 26px', borderRadius: 10, fontWeight: 700, fontSize: 16, textDecoration: 'none', boxShadow: '0 6px 20px rgba(232,135,58,0.4)' }}>
              Benchmark my clinic
            </a>
            <a href="#gaps" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', padding: '14px 26px', borderRadius: 10, fontWeight: 600, fontSize: 16, textDecoration: 'none', border: '1px solid rgba(255,255,255,0.3)' }}>
              See the evidence gaps
            </a>
          </div>
        </div>
      </section>

      {/* Stats band */}
      <section style={{ maxWidth: 1080, margin: '0 auto', padding: `${SP * 4}px ${SP * 2}px 0` }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: SP * 2 }}>
          {[
            { n: '22,000', l: 'Cases in the founding registry cohort' },
            { n: '~100k', l: 'Structured visits captured per year' },
            { n: '5 appliances', l: 'Benchmarked across 6 indications' },
            { n: 'Birth\u2192adol.', l: 'Longitudinal linkage for equity analysis' },
          ].map((s) => (
            <div key={s.l} style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 14, padding: SP * 2.5 }}>
              <div style={{ fontSize: 26, fontWeight: 800, color: COLORS.primary }}>{s.n}</div>
              <div style={{ fontSize: 14, color: COLORS.sub, marginTop: 4 }}>{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Explorer */}
      <section id="explorer" style={{ maxWidth: 1080, margin: '0 auto', padding: `${SP * 6}px ${SP * 2}px` }}>
        <h2 style={{ fontSize: 28, margin: `0 0 ${SP}px`, letterSpacing: -0.4 }}>Benchmark explorer</h2>
        <p style={{ color: COLORS.sub, margin: `0 0 ${SP * 3}px`, maxWidth: 640, fontSize: 16 }}>
          Pick an appliance and indication, then enter your clinic&apos;s numbers. OrthoBench compares you to population norms and flags under-performing combinations.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: SP * 3, alignItems: 'start' }}>
          {/* Controls */}
          <div style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 16, padding: SP * 3 }}>
            <div style={{ marginBottom: SP * 2 }}>
              <label htmlFor="appliance" style={{ display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Appliance type</label>
              <select id="appliance" value={appliance} onChange={(e) => setAppliance(e.target.value as Appliance)} style={inputStyle}>
                {appliances.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: SP * 3 }}>
              <label htmlFor="indication" style={{ display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Treatment indication</label>
              <select id="indication" value={indication} onChange={(e) => setIndication(e.target.value as Indication)} style={inputStyle}>
                {indications.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>

            <div style={{ borderTop: `1px solid ${COLORS.line}`, paddingTop: SP * 2 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: COLORS.sub, textTransform: 'uppercase', letterSpacing: 0.5, margin: `0 0 ${SP * 1.5}px` }}>Your clinic&apos;s numbers</p>
              <SliderRow label="Success rate" value={success} min={45} max={97} unit="%" onChange={setSuccess} />
              <SliderRow label="Avg visits / case" value={visits} min={6} max={30} unit="" onChange={setVisits} />
              <SliderRow label="Avg duration" value={months} min={8} max={34} unit=" mo" onChange={setMonths} />
            </div>
          </div>

          {/* Results */}
          <div style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 16, padding: SP * 3 }}>
            <div style={{ fontSize: 14, color: COLORS.sub, marginBottom: SP }}>
              Population sample: <strong style={{ color: COLORS.ink }}>{n.cases.toLocaleString()} cases</strong>
            </div>
            <Bar label="Success rate" clinic={success} pop={n.success} max={100} unit="%" higherBetter />
            <Bar label="Visits per case" clinic={visits} pop={n.visits} max={32} unit="" higherBetter={false} />
            <Bar label="Duration (months)" clinic={months} pop={n.months} max={36} unit=" mo" higherBetter={false} />

            <div style={{ display: 'flex', gap: SP * 2, flexWrap: 'wrap', marginTop: SP }}>
              <Pctile label="Success percentile" value={successPct} />
              <Pctile label="Efficiency percentile" value={visitsPct} />
            </div>

            <div style={{ marginTop: SP * 2.5, background: flags.length ? '#fdf2ec' : '#eaf7f0', border: `1px solid ${flags.length ? '#f2cbb3' : '#bfe6d3'}`, borderRadius: 12, padding: SP * 2 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: SP, marginBottom: flags.length ? SP : 0 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path d={flags.length ? 'M12 3 L22 20 H2 Z' : 'M4 12 l5 5 L20 6'} fill="none" stroke={flags.length ? COLORS.warn : COLORS.good} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  {flags.length ? <circle cx="12" cy="16" r="1" fill={COLORS.warn} /> : null}
                </svg>
                <strong style={{ color: flags.length ? COLORS.warn : COLORS.good, fontSize: 15 }}>
                  {flags.length ? `${flags.length} benchmark flag${flags.length > 1 ? 's' : ''}` : 'At or above population norms'}
                </strong>
              </div>
              {flags.map((f) => (
                <p key={f} style={{ margin: '6px 0 0', fontSize: 14, color: COLORS.ink }}>{f}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Equity */}
      <section id="equity" style={{ background: '#fff', borderTop: `1px solid ${COLORS.line}`, borderBottom: `1px solid ${COLORS.line}` }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', padding: `${SP * 6}px ${SP * 2}px` }}>
          <h2 style={{ fontSize: 28, margin: `0 0 ${SP}px`, letterSpacing: -0.4 }}>Equity &amp; access insights</h2>
          <p style={{ color: COLORS.sub, margin: `0 0 ${SP * 3}px`, maxWidth: 660, fontSize: 16 }}>
            Linked longitudinal data reveals patterns single clinics never see. In the founding cohort, visit access held steady across socioeconomic quintiles — the kind of finding only a large registry surfaces.
          </p>
          <div style={{ background: COLORS.bg, border: `1px solid ${COLORS.line}`, borderRadius: 16, padding: SP * 3 }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: SP * 2 }}>Orthodontic visits per child by socioeconomic quintile</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: SP * 2, height: 180 }}>
              {[
                { q: 'Q1 lowest', v: 8.6 },
                { q: 'Q2', v: 8.9 },
                { q: 'Q3', v: 8.4 },
                { q: 'Q4', v: 8.8 },
                { q: 'Q5 highest', v: 8.7 },
              ].map((d) => (
                <div key={d.q} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.primary }}>{d.v}</span>
                  <div style={{ width: '100%', maxWidth: 60, height: `${(d.v / 10) * 130}px`, background: `linear-gradient(${COLORS.primary}, ${COLORS.primaryDark})`, borderRadius: '6px 6px 0 0' }} />
                  <span style={{ fontSize: 12, color: COLORS.sub, textAlign: 'center' }}>{d.q}</span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 13, color: COLORS.sub, marginTop: SP * 2, marginBottom: 0 }}>
              Near-flat distribution indicates equitable access across income groups — feeds directly into public-payer cost-effectiveness models.
            </p>
          </div>
        </div>
      </section>

      {/* Evidence gaps */}
      <section id="gaps" style={{ maxWidth: 1080, margin: '0 auto', padding: `${SP * 6}px ${SP * 2}px` }}>
        <h2 style={{ fontSize: 28, margin: `0 0 ${SP}px`, letterSpacing: -0.4 }}>Evidence gaps registries can close</h2>
        <p style={{ color: COLORS.sub, margin: `0 0 ${SP * 3}px`, maxWidth: 640, fontSize: 16 }}>
          The aligner consensus flags long-standing gaps that only continuously updated, real-world data can fill.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: SP * 2 }}>
          {[
            { t: 'Treatment duration', d: 'Real-world timelines by appliance and indication — beyond controlled trials.', pct: 62 },
            { t: 'Relapse rates', d: 'Longitudinal follow-up quantifying stability years after debonding.', pct: 41 },
            { t: 'Root resorption', d: 'Population-scale incidence linked to appliance and duration.', pct: 33 },
            { t: 'Cost-effectiveness', d: 'Visits, chair-time and outcomes combined for payer models.', pct: 55 },
          ].map((g) => (
            <div key={g.t} style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 14, padding: SP * 2.5 }}>
              <h3 style={{ margin: `0 0 ${SP}px`, fontSize: 17 }}>{g.t}</h3>
              <p style={{ fontSize: 14, color: COLORS.sub, margin: `0 0 ${SP * 1.5}px` }}>{g.d}</p>
              <div style={{ fontSize: 12, color: COLORS.sub, marginBottom: 5 }}>Registry coverage so far</div>
              <div style={{ height: 8, background: '#eef4f4', borderRadius: 4 }}>
                <div style={{ width: `${g.pct}%`, height: '100%', background: COLORS.accent, borderRadius: 4 }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Customers + CTA */}
      <section style={{ background: COLORS.primaryDark, color: '#fff' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', padding: `${SP * 6}px ${SP * 2}px`, textAlign: 'center' }}>
          <div style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, color: '#a8d3d1', marginBottom: SP * 2 }}>Built for platforms &amp; payers</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: SP * 3, marginBottom: SP * 5 }}>
            {logoNames.map((name) => (
              <span key={name} style={{ fontSize: 16, fontWeight: 700, color: '#cfe6e5' }}>{name}</span>
            ))}
          </div>
          <h2 style={{ fontSize: 'clamp(24px,4vw,34px)', margin: `0 0 ${SP * 1.5}px`, letterSpacing: -0.4 }}>Make routine care your evidence engine.</h2>
          <p style={{ maxWidth: 560, margin: `0 auto ${SP * 3}px`, color: '#dff0ef', fontSize: 17 }}>
            Connect your EHR or claims feed and get continuously updated benchmarks in weeks, not years.
          </p>
          <a href="#explorer" data-cta="request-registry-access" style={{ background: COLORS.accent, color: '#fff', padding: '15px 30px', borderRadius: 10, fontWeight: 700, fontSize: 16, textDecoration: 'none', display: 'inline-block', boxShadow: '0 6px 20px rgba(232,135,58,0.4)' }}>
            Request registry access
          </a>
        </div>
      </section>

      <footer style={{ maxWidth: 1080, margin: '0 auto', padding: `${SP * 3}px ${SP * 2}px`, fontSize: 12.5, color: COLORS.sub }}>
        <p style={{ margin: 0 }}>Prototype for demonstration. Benchmark figures are illustrative mock data derived from published population-study patterns. OrthoBench is a concept design.</p>
      </footer>
    </div>
  );
}

function SliderRow({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (v: number) => void }) {
  const id = 'sl-' + label.replace(/\s+/g, '-');
  return (
    <div style={{ marginBottom: SP * 2 }}>
      <label htmlFor={id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
        <span>{label}</span>
        <span style={{ color: COLORS.primary }}>{value}{unit}</span>
      </label>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ width: '100%', accentColor: COLORS.primary }} />
    </div>
  );
}

function Pctile({ label, value }: { label: string; value: number }) {
  const color = value >= 60 ? COLORS.good : value >= 40 ? COLORS.accent : COLORS.warn;
  return (
    <div style={{ flex: 1, minWidth: 120, background: COLORS.bg, borderRadius: 12, padding: SP * 1.5, textAlign: 'center', border: `1px solid ${COLORS.line}` }}>
      <div style={{ fontSize: 28, fontWeight: 800, color }}>{value}<span style={{ fontSize: 14 }}>th</span></div>
      <div style={{ fontSize: 12.5, color: COLORS.sub }}>{label}</div>
    </div>
  );
}
