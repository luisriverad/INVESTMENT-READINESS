import { useState } from 'react';

/* ============================================================
   EVALUACIÓN DE INVERSIÓN — 5 preguntas financieras
   Powered by AXON B2B
   ============================================================ */

type Semaforo = { estado: string; etiqueta: string };
type Datos = {
  caja: string; gastosMes: string; meses: string;
  deuda: string; ebitda: string;
  capital: string; intereses: string; flujoServicio: string; impuestos: string; deltaCT: string; flujoAuto: string;
  flujoOperativo: string; capex: string; inversion: string;
  pctCaja: string; nuevoServicio: string;
};

const EJEMPLO = {
  caja: '30', gastosMes: '4', meses: '2',
  deuda: '30', ebitda: '25',
  capital: '4', intereses: '2', flujoServicio: '15', impuestos: '5', deltaCT: '1', flujoAuto: 'si',
  flujoOperativo: '19', capex: '4', inversion: '24',
  pctCaja: '60', nuevoServicio: '2.9',
};

const T = {
  tinta: '#0B0B0C',
  papel: '#F4F3EE',
  blanco: '#FFFFFF',
  linea: '#E2E0D8',
  gris: '#6B6A64',
  lima: '#D3FF00',
  verde: '#14803C', verdeBg: '#ECF7F0',
  ambar: '#B45309', ambarBg: '#FDF3E3',
  rojo: '#B42318', rojoBg: '#FDECEA',
  neutro: '#6B6A64', neutroBg: '#F0EFE9',
};

const num = (s: string) => {
  const x = parseFloat(String(s).replace(/[, $]/g, ''));
  return isFinite(x) ? x : 0;
};
const ok = (x: number) => isFinite(x) && !isNaN(x);
const fmt = (x: number, dec = 2) =>
  ok(x) ? x.toLocaleString('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : '—';
const money = (x: number) => (ok(x) ? '$' + fmt(x) + ' M' : '—');
const mult = (x: number) => (ok(x) ? fmt(x) + 'x' : '—');

const color = (e: string) => (e === 'verde' ? T.verde : e === 'ambar' ? T.ambar : e === 'rojo' ? T.rojo : T.neutro);
const fondo = (e: string) => (e === 'verde' ? T.verdeBg : e === 'ambar' ? T.ambarBg : e === 'rojo' ? T.rojoBg : T.neutroBg);

/* --------- captura en pesos: $ y separador de miles --------- */
const limpiar = (v: string) => {
  let s = String(v).replace(/[^0-9.\-]/g, '');
  const neg = s.startsWith('-');
  s = s.replace(/-/g, '');
  const partes = s.split('.');
  s = partes.length > 1 ? partes[0] + '.' + partes.slice(1).join('') : s;
  return (neg ? '-' : '') + s;
};
const agrupar = (v: string) => {
  const s = limpiar(v);
  if (s === '' || s === '-') return s;
  const neg = s.startsWith('-');
  const cuerpo = neg ? s.slice(1) : s;
  const partes = cuerpo.split('.');
  const entero = (partes[0] || '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const dec = partes.length > 1 ? '.' + partes[1] : '';
  return (neg ? '-' : '') + entero + dec;
};

/* --------- semáforos (criterios del curso) --------- */
const semCaja = (x: number) => {
  if (!ok(x)) return { estado: 'neutro', etiqueta: 'Sin dato' };
  if (x <= 0) return { estado: 'rojo', etiqueta: 'No hay holgura' };
  return { estado: 'verde', etiqueta: 'Hay holgura' };
};
const semApalancamiento = (x: number) => {
  if (!ok(x)) return { estado: 'neutro', etiqueta: 'Sin dato' };
  if (x < 1.5) return { estado: 'verde', etiqueta: 'Margen para endeudarse' };
  if (x <= 2.5) return { estado: 'ambar', etiqueta: 'Margen limitado' };
  return { estado: 'rojo', etiqueta: 'Sin margen' };
};
const semDscr = (x: number) => {
  if (!ok(x)) return { estado: 'neutro', etiqueta: 'Sin dato' };
  if (x > 1.5) return { estado: 'verde', etiqueta: 'Cubre con holgura' };
  if (x >= 1.2) return { estado: 'ambar', etiqueta: 'Cubre justo' };
  return { estado: 'rojo', etiqueta: 'No alcanza' };
};
const semPeso = (x: number) => {
  if (!ok(x)) return { estado: 'neutro', etiqueta: 'Sin dato' };
  if (x < 2) return { estado: 'verde', etiqueta: 'Inversión absorbible' };
  if (x <= 3.5) return { estado: 'ambar', etiqueta: 'Inversión pesada' };
  return { estado: 'rojo', etiqueta: 'Compromete varios años' };
};

/* ---------------- motor de cálculo ---------------- */
function calcular(d: Datos) {
  const caja = num(d.caja);
  const gastosMes = num(d.gastosMes);
  const meses = num(d.meses);
  const cajaMinima = gastosMes * meses;
  const cajaDisponible = caja - cajaMinima;

  const deuda = num(d.deuda);
  const ebitda = num(d.ebitda);
  const baseCaja = Math.max(cajaDisponible, 0);
  const deudaNeta = deuda - baseCaja;
  const apalancamiento = ebitda > 0 ? deudaNeta / ebitda : NaN;

  const capital = num(d.capital);
  const intereses = num(d.intereses);
  const servicio = capital + intereses;

  const impuestos = num(d.impuestos);
  const deltaCT = num(d.deltaCT);
  const capex = num(d.capex);
  const flujoCalculado = ebitda - impuestos - deltaCT - capex;
  const flujoServicio = d.flujoAuto === 'no' ? num(d.flujoServicio) : flujoCalculado;
  const dscr = servicio > 0 ? flujoServicio / servicio : NaN;

  const flujoOperativo = num(d.flujoOperativo);
  const fcf = flujoOperativo - capex;
  const inversion = num(d.inversion);
  const peso = fcf > 0 ? inversion / fcf : NaN;

  const pctCaja = Math.min(100, Math.max(0, num(d.pctCaja)));
  const montoCaja = (inversion * pctCaja) / 100;
  const montoDeuda = inversion - montoCaja;

  const cajaPost = caja - montoCaja;
  const cajaDisponiblePost = cajaPost - cajaMinima;
  const deudaPost = deuda + montoDeuda;
  const basePost = baseCaja - montoCaja;
  const deudaNetaPost = deudaPost - basePost;
  const apalancamientoPost = ebitda > 0 ? deudaNetaPost / ebitda : NaN;

  const nuevoServicio = num(d.nuevoServicio);
  const servicioPost = servicio + nuevoServicio;
  const dscrPost = servicioPost > 0 ? flujoServicio / servicioPost : NaN;
  const fcfPost = fcf - nuevoServicio;

  const tocaOxigeno = montoCaja > cajaDisponible + 0.0001;

  return {
    caja, gastosMes, meses, cajaMinima, cajaDisponible,
    deuda, ebitda, baseCaja, basePost, deudaNeta, apalancamiento,
    capital, intereses, servicio, impuestos, deltaCT, flujoCalculado, flujoServicio, dscr,
    flujoOperativo, capex, fcf, inversion, peso,
    pctCaja, montoCaja, montoDeuda,
    cajaPost, cajaDisponiblePost, deudaPost, deudaNetaPost, apalancamientoPost,
    nuevoServicio, servicioPost, dscrPost, fcfPost, tocaOxigeno,
  };
}

type Calculo = ReturnType<typeof calcular>;

/* ---------------- piezas de UI ---------------- */
function Campo(p: { etiqueta: string; nota?: string; valor: string; onChange: (v: string) => void; unidad?: string; moneda?: boolean }) {
  const esMoneda = p.moneda !== false;
  return (
    <label className="campo">
      <span className="campo-lb">{p.etiqueta}</span>
      <span className={'campo-in' + (esMoneda ? ' con-signo' : '')}>
        {esMoneda ? <span className="campo-pf">$</span> : null}
        <input
          type="text"
          inputMode="decimal"
          value={esMoneda ? agrupar(p.valor) : p.valor}
          onChange={(e) => p.onChange(esMoneda ? limpiar(e.target.value) : e.target.value)}
          aria-label={p.etiqueta}
        />
        {p.unidad ? <span className="campo-un">{p.unidad}</span> : null}
      </span>
      {p.nota ? <span className="campo-nt">{p.nota}</span> : null}
    </label>
  );
}

function Resultado(p: { titulo: string; valor: string; sem: Semaforo; lectura: string }) {
  return (
    <div className="resultado" style={{ background: fondo(p.sem.estado), borderColor: color(p.sem.estado) }}>
      <div className="res-top">
        <span className="res-tt">{p.titulo}</span>
        <span className="res-sm" style={{ color: color(p.sem.estado) }}>
          <i style={{ background: color(p.sem.estado) }} />
          {p.sem.etiqueta}
        </span>
      </div>
      <div className="res-vl" style={{ color: color(p.sem.estado) }}>{p.valor}</div>
      <p className="res-lc">{p.lectura}</p>
    </div>
  );
}

function Formula(p: { texto: string; pasos: string[][] }) {
  return (
    <div className="formula">
      <div className="fo-tt">Fórmula</div>
      <div className="fo-fx">{p.texto}</div>
      <div className="fo-ps">
        {p.pasos.map((r, i) => (
          <div className="fo-rw" key={i}>
            <span>{r[0]}</span>
            <b>{r[1]}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

function Barra(p: { segmentos: { valor: number; color: string; nombre: string }[] }) {
  const total = p.segmentos.reduce((a, s) => a + Math.max(s.valor, 0), 0) || 1;
  return (
    <div className="barra">
      <div className="ba-tr">
        {p.segmentos.map((s, i) => (
          <span key={i} style={{ width: (Math.max(s.valor, 0) / total) * 100 + '%', background: s.color }} />
        ))}
      </div>
      <div className="ba-lg">
        {p.segmentos.map((s, i) => (
          <span key={i}>
            <i style={{ background: s.color }} />
            {s.nombre} {money(s.valor)}
          </span>
        ))}
      </div>
    </div>
  );
}

function Nota(p: { children: any }) {
  return <div className="nota">{p.children}</div>;
}

/* ---------------- pestañas ---------------- */
const MAPA = [
  { id: 1, pregunta: '¿Cuánto efectivo realmente puedo usar?', formula: 'Caja − Caja mínima' },
  { id: 2, pregunta: '¿Qué tan endeudado estoy?', formula: 'Deuda neta / EBITDA' },
  { id: 3, pregunta: '¿Qué tan cómodamente puedo pagar mis deudas?', formula: 'Flujo disponible / (Capital + intereses)' },
  { id: 4, pregunta: '¿Cuánto efectivo libre genera realmente la empresa?', formula: 'Flujo operativo − CAPEX' },
  { id: 5, pregunta: '¿Cómo queda la empresa DESPUÉS de hacer la inversión?', formula: 'Recalcular caja + deuda + apalancamiento + DSCR' },
];
const PESTANAS = [
  { id: 0, clave: 'Marco', quees: '', titulo: 'Cómo se decide', sigla: '', pregunta: 'No basta con que el proyecto pueda pagar la inversión. La empresa tiene que poder sobrevivir el camino hasta que la inversión empiece a pagar.' },
  { id: 1, clave: 'Liquidez', quees: 'Es el efectivo que la empresa puede comprometer hoy sin quedarse sin oxígeno: todo lo que hay en bancos, menos la reserva que la operación necesita para seguir pagando nómina, proveedores, renta e impuestos durante los meses que la dirección defina.', titulo: 'Caja disponible real', sigla: '', pregunta: '¿Cuánto puedo invertir sin tocar el oxígeno de la empresa?' },
  { id: 2, clave: 'Apalancamiento', quees: 'Toma la deuda financiera total, réstale la caja que realmente está disponible y compara el resultado contra el EBITDA anual.|Mientras menor sea el resultado, menor es el nivel de endeudamiento y mayor el margen para asumir nueva deuda.', titulo: 'Deuda neta ajustada / EBITDA', sigla: 'EBITDA = Earnings Before Interest, Taxes, Depreciation and Amortization · Utilidad antes de intereses, impuestos, depreciación y amortización', pregunta: '¿Qué tan endeudada está la empresa?' },
  { id: 3, clave: 'Cobertura', quees: 'Compara el efectivo que genera el negocio contra lo que tiene que pagar de deuda en el año, capital más intereses. Ya no pregunta cuánto debes, sino si el dinero alcanza para pagarlo.', titulo: 'DSCR', sigla: 'DSCR = Debt Service Coverage Ratio · Razón de cobertura del servicio de la deuda', pregunta: '¿El efectivo alcanza para pagar la deuda?' },
  { id: 4, clave: 'Generación', quees: 'Es el efectivo que queda realmente libre después de operar y de reponer lo que el negocio necesita para seguir funcionando. Utilidad, EBITDA y efectivo disponible no son lo mismo: esto último es lo único que puedes comprometer en una inversión.', titulo: 'Free Cash Flow', sigla: 'FCF = Free Cash Flow · Flujo de efectivo libre. CAPEX = Capital Expenditure · Inversión en activos', pregunta: '¿Cuánto efectivo libre genera de verdad el negocio?' },
  { id: 5, clave: 'Simulación', quees: 'Recalcula la empresa como si la inversión ya hubiera ocurrido: nueva caja, nueva deuda, nuevo apalancamiento y nueva cobertura. Aquí se ve si el proyecto cabe en el balance o lo rompe.', titulo: 'Posición post-inversión', sigla: '', pregunta: '¿Cómo queda la empresa el día después de invertir?' },
];

export default function App() {
  const [d, setD] = useState<Datos>(EJEMPLO);
  const [tab, setTab] = useState<number>(0);
  const c = calcular(d);
  const activa = PESTANAS.filter((p) => p.id === tab)[0] || PESTANAS[0];

  const set = (k: string) => (v: string) => setD((prev) => ({ ...prev, [k]: v }));

  const s1 = semCaja(c.cajaDisponible);
  const s2 = semApalancamiento(c.apalancamiento);
  const s3 = semDscr(c.dscr);
  const s4 = semPeso(c.peso);
  const s1p = semCaja(c.cajaDisponiblePost);
  const s2p = semApalancamiento(c.apalancamientoPost);
  const s3p = semDscr(c.dscrPost);

  const banderas = [s1p, s2p, s3p, s4];
  const rojos = banderas.filter((s) => s.estado === 'rojo').length;
  const ambares = banderas.filter((s) => s.estado === 'ambar').length;
  const veredicto =
    rojos > 0
      ? { estado: 'rojo', corto: 'No procede', titulo: 'No procede en estos términos', texto: 'Hay ' + rojos + ' indicador(es) en rojo después de la inversión. Cambia el monto, la mezcla de financiamiento o el plazo antes de decidir.' }
      : ambares > 0
      ? { estado: 'ambar', titulo: 'Procede con condiciones', texto: 'Ningún indicador queda en rojo, pero ' + ambares + ' queda(n) en zona de vigilancia. Define disparadores de alerta antes de firmar.' }
      : { estado: 'verde', corto: 'Procede', titulo: 'Procede', texto: 'La empresa absorbe la inversión y conserva liquidez, margen de endeudamiento y cobertura de deuda.' };

  const cinta = [
    { n: 1, k: 'Caja disponible', v: money(c.cajaDisponible), s: s1 },
    { n: 2, k: 'Apalancamiento', v: mult(c.apalancamiento), s: s2 },
    { n: 3, k: 'DSCR', v: mult(c.dscr), s: s3 },
    { n: 4, k: 'Free Cash Flow', v: money(c.fcf), s: s4 },
    { n: 5, k: 'Veredicto', v: veredicto.corto, s: { estado: veredicto.estado, etiqueta: 'post-inversión' } },
  ];

  return (
    <div className="app">
      <style>{CSS}</style>

      <header className="hd">
        <div className="hd-in">
          <div className="hd-lf">
            <img
              className="hd-logo"
              src="/savantix-logo.png"
              alt="Savantix Capital — Banca de Inversión y Desarrollo Empresarial"
            />
            <span className="hd-sep" />
            <div>
              <div className="hd-ey">Consola de decisión</div>
              <h1>Evaluación de inversión</h1>
            </div>
          </div>
          <div className="hd-rt">
            <button className="btn" onClick={() => setD(EJEMPLO)}>Restablecer ejemplo</button>
          </div>
        </div>
      </header>

      <div className="cinta">
        {cinta.map((x) => (
          <button
            key={x.n}
            className={'ci-it' + (tab === x.n ? ' on' : '')}
            onClick={() => setTab(x.n)}
            style={{ borderBottomColor: tab === x.n ? T.tinta : 'transparent' }}
          >
            <span className="ci-nm">{x.n}</span>
            <span className="ci-kb">{x.k}</span>
            <span className="ci-vl" style={{ color: color(x.s.estado) }}>
              <i style={{ background: color(x.s.estado) }} />
              {x.v}
            </span>
          </button>
        ))}
      </div>

      <nav className="tabs">
        {PESTANAS.map((p) => (
          <button key={p.id} className={'tb' + (tab === p.id ? ' on' : '')} onClick={() => setTab(p.id)}>
            <span className="tb-nm">{String(p.id).padStart(2, '0')}</span>
            <span className="tb-tx">
              <b>{p.titulo}</b>
              <em>{p.clave}</em>
            </span>
          </button>
        ))}
      </nav>

      <main className="main">
        <div className="pregunta">
          <span className="pr-tt">{activa.pregunta}</span>
          {activa.quees ? (
            <span className="pr-ex">
              {activa.quees.split('|').map((t, i) => (
                <span key={i}>{t}</span>
              ))}
            </span>
          ) : null}
          {activa.sigla ? <span className="sigla">{activa.sigla}</span> : null}
        </div>

        {tab === 0 && (
          <section className="panel">
            <h2>Las cinco preguntas, en orden</h2>
            <div className="mapa">
              {MAPA.map((m) => (
                <button className="mapa-it" key={m.id} onClick={() => setTab(m.id)}>
                  <span className="mp-nm">{m.id}</span>
                  <span className="mp-tx">
                    <b>{m.pregunta}</b>
                    <span>{m.formula}</span>
                  </span>
                  <span className="mp-ar">→</span>
                </button>
              ))}
            </div>
            <Nota>Las primeras cuatro miden la empresa de hoy. La quinta la vuelve a medir con la inversión ya hecha: es la única que responde si el negocio sobrevive el camino.</Nota>
          </section>
        )}

        {tab === 1 && (
          <section className="grid">
            <div className="panel">
              <h2>Datos</h2>
              <Campo etiqueta="Caja y bancos" nota="Todo el efectivo líquido que la empresa tiene hoy, incluidas inversiones que puedas convertir en dinero en 24 horas." valor={d.caja} onChange={set('caja')} />
              <Campo etiqueta="Gastos operativos mensuales" nota="Lo que sale cada mes para que la empresa siga funcionando: nómina, proveedores, renta, impuestos y gastos de operación." valor={d.gastosMes} onChange={set('gastosMes')} />
              <Campo etiqueta="Meses de protección" nota="Cuántos meses de gastos quieres poder cubrir sin depender de una sola venta. Lo define la dirección, no el contador." valor={d.meses} onChange={set('meses')} unidad="meses" moneda={false} />
            </div>
            <div className="panel">
              <h2>Resultado</h2>
              <Formula
                texto="Caja disponible = Caja y bancos − Caja mínima operativa"
                pasos={[
                  ['Caja mínima = ' + money(c.gastosMes) + ' × ' + fmt(c.meses, 1) + ' meses', money(c.cajaMinima)],
                  ['Caja y bancos', money(c.caja)],
                  ['Caja disponible para invertir', money(c.cajaDisponible)],
                ]}
              />
              <Barra
                segmentos={[
                  { valor: c.cajaMinima, color: T.tinta, nombre: 'Oxígeno operativo' },
                  { valor: Math.max(c.cajaDisponible, 0), color: T.verde, nombre: 'Libre para invertir' },
                ]}
              />
              <Resultado
                titulo="Caja disponible para invertir"
                valor={money(c.cajaDisponible)}
                sem={s1}
                lectura={
                  c.cajaDisponible > 0
                    ? 'Puedes comprometer hasta ' + money(c.cajaDisponible) + ' de recursos propios sin tocar el efectivo que la operación necesita para funcionar.'
                    : 'La caja actual no cubre ni siquiera la reserva operativa. Cualquier inversión con recursos propios se financia con el oxígeno del negocio.'
                }
              />
            </div>
          </section>
        )}

        {tab === 2 && (
          <section className="grid">
            <div className="panel">
              <h2>Datos</h2>
              <Campo etiqueta="Deuda financiera total" nota="Créditos bancarios, préstamos, bonos, arrendamientos financieros. No incluye cuentas por pagar de operación." valor={d.deuda} onChange={set('deuda')} />
              <Campo etiqueta="EBITDA anual" nota="Utilidad operativa antes de intereses, impuestos, depreciación y amortización. Lo que genera el negocio antes de cualquier decisión de financiamiento." valor={d.ebitda} onChange={set('ebitda')} />
              <Derivado
                etiqueta="Caja disponible para reducir deuda"
                valor={money(c.baseCaja)}
                origen="Pestaña 01"
                cuenta={money(c.caja) + ' de caja − ' + money(c.cajaMinima) + ' de reserva mínima operativa'}
                nota="No toda la caja del balance está realmente disponible: primero se preserva el dinero que la operación necesita para funcionar. Se actualiza sola al cambiar la pestaña 01."
              />
            </div>
            <div className="panel">
              <h2>Resultado</h2>
              <Formula
                texto="Deuda neta ajustada / EBITDA = (Deuda financiera − Caja disponible) ÷ EBITDA anual"
                pasos={[
                  ['Deuda financiera − caja disponible: ' + money(c.deuda) + ' − ' + money(c.baseCaja), money(c.deudaNeta)],
                  ['EBITDA anual', money(c.ebitda)],
                  ['Apalancamiento', mult(c.apalancamiento)],
                ]}
              />
              <Escala valor={c.apalancamiento} cortes={[1.5, 2.5]} max={4} invertido />
              <Resultado
                titulo="Deuda neta ajustada / EBITDA"
                valor={mult(c.apalancamiento)}
                sem={s2}
                lectura={'La deuda neta ajustada equivale a ' + fmt(c.apalancamiento) + ' años de EBITDA. Mientras más alto el múltiplo, menor capacidad para asumir deuda adicional.'}
              />
              <Nota>Criterio de clase: menos de 1.5x verde · 1.5x a 2.5x amarillo · más de 2.5x rojo. El límite real lo fija el banco y el sector.</Nota>
            </div>
          </section>
        )}

        {tab === 3 && (
          <section className="grid">
            <div className="panel">
              <h2>Datos</h2>
              <Campo etiqueta="Pago de capital del año" nota="Amortización del principal que vence en los próximos 12 meses, sin contar intereses." valor={d.capital} onChange={set('capital')} />
              <Campo etiqueta="Intereses del año" nota="Costo financiero de toda la deuda durante los próximos 12 meses." valor={d.intereses} onChange={set('intereses')} />
              <div className="desglose">
                <span className="campo-lb">Flujo disponible para servicio de deuda</span>
                <span className="campo-nt">EBITDA − impuestos − aumento en capital de trabajo − CAPEX necesario.</span>
                {d.flujoAuto === 'no' ? (
                  <div className="dg-mn">
                    <Campo etiqueta="Cifra capturada a mano" nota="Úsalo solo si ya tienes un flujo validado por el área financiera y no quieres que se recalcule." valor={d.flujoServicio} onChange={set('flujoServicio')} />
                    <div className="tg-bt">
                      <button onClick={() => setD((prev) => ({ ...prev, flujoAuto: 'si' }))}>Volver a calcularlo ({money(c.flujoCalculado)})</button>
                    </div>
                  </div>
                ) : (
                  <div className="dg">
                    <div className="dg-rw liga">
                      <span>EBITDA anual <em>pestaña 02</em></span>
                      <b>{money(c.ebitda)}</b>
                    </div>
                    <div className="dg-ed">
                      <Campo etiqueta="− Impuestos" nota="ISR que la empresa paga en efectivo durante el año, no el gasto contable." valor={d.impuestos} onChange={set('impuestos')} />
                      <Campo etiqueta="− Aumento en capital de trabajo" nota="Efectivo que se queda amarrado al crecer clientes por cobrar e inventarios. Si el capital de trabajo baja, captura la cifra en negativo." valor={d.deltaCT} onChange={set('deltaCT')} />
                    </div>
                    <div className="dg-rw liga">
                      <span>− CAPEX necesario <em>pestaña 04</em></span>
                      <b>{money(c.capex)}</b>
                    </div>
                    <div className="dg-tt">
                      <span>= Flujo disponible</span>
                      <b>{money(c.flujoServicio)}</b>
                    </div>
                    <div className="tg-bt">
                      <button onClick={() => setD((prev) => ({ ...prev, flujoAuto: 'no', flujoServicio: String(c.flujoCalculado) }))}>Capturar la cifra a mano</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="panel">
              <h2>Resultado</h2>
              <Formula
                texto="DSCR = Flujo disponible ÷ Servicio anual de deuda"
                pasos={[
                  ['Servicio de deuda: capital + intereses', money(c.servicio)],
                  ['Flujo disponible: EBITDA − impuestos − Δ capital de trabajo − CAPEX', money(c.flujoServicio)],
                  ['Cobertura', mult(c.dscr)],
                ]}
              />
              <Escala valor={c.dscr} cortes={[1.2, 1.5]} max={2.5} />
              <Resultado
                titulo="DSCR"
                valor={mult(c.dscr)}
                sem={s3}
                lectura={'Por cada $1 que debo pagar de deuda, genero $' + fmt(c.dscr) + ' para cubrirlo.'}
              />
              <Nota>Aquí ya no preguntas cuánto debes, sino si el efectivo alcanza. Criterio de clase: más de 1.5x verde · 1.2x a 1.5x amarillo · menos de 1.2x rojo.</Nota>
            </div>
          </section>
        )}

        {tab === 4 && (
          <section className="grid">
            <div className="panel">
              <h2>Datos</h2>
              <Campo etiqueta="Flujo de efectivo operativo" nota="Efectivo que deja el negocio después de cobrar a clientes y pagar proveedores, nómina, renta, impuestos y demás gastos de operación. Ej.: entran $20 M y salen $10 M → flujo operativo = $10 M." valor={d.flujoOperativo} onChange={set('flujoOperativo')} />
              <Campo etiqueta="CAPEX necesario" nota="Inversión para mantener funcionando el negocio actual. Ej.: reemplazar una máquina que ya se dañó." valor={d.capex} onChange={set('capex')} />
              <Campo etiqueta="Inversión propuesta" nota="Monto del nuevo proyecto que quieres evaluar. Ej.: abrir una nueva planta o comprar otra empresa." valor={d.inversion} onChange={set('inversion')} />
            </div>
            <div className="panel">
              <h2>Resultado</h2>
              <Formula
                texto="Free Cash Flow = Flujo operativo − CAPEX necesario"
                pasos={[
                  ['Flujo operativo', money(c.flujoOperativo)],
                  ['CAPEX necesario', '− ' + money(c.capex)],
                  ['Free Cash Flow', money(c.fcf)],
                  ['Peso de la inversión: ' + money(c.inversion) + ' ÷ ' + money(c.fcf), mult(c.peso)],
                ]}
              />
              <Barra
                segmentos={[
                  { valor: c.capex, color: T.tinta, nombre: 'CAPEX de mantenimiento' },
                  { valor: Math.max(c.fcf, 0), color: T.verde, nombre: 'Efectivo libre' },
                ]}
              />
              <Resultado
                titulo="Peso de la inversión sobre el FCF"
                valor={mult(c.peso)}
                sem={s4}
                lectura={'La inversión equivale a ' + fmt(c.peso) + ' años completos del Free Cash Flow actual. Ese efectivo es el mismo que compite con pago de deuda, dividendos y acumulación de caja.'}
              />
              <Nota>Utilidad ≠ EBITDA ≠ efectivo disponible. El Free Cash Flow es lo único que realmente puedes comprometer.</Nota>
            </div>
          </section>
        )}

        {tab === 5 && (
          <section className="grid">
            <div className="panel">
              <h2>Estructura de la inversión</h2>
              <Campo etiqueta="Inversión propuesta" nota="Monto del nuevo proyecto que quieres evaluar. Ej.: abrir una nueva planta o comprar otra empresa." valor={d.inversion} onChange={set('inversion')} />
              <label className="campo">
                <span className="campo-lb">Porcentaje financiado con caja</span>
                <input className="slider" type="range" min="0" max="100" step="5" value={d.pctCaja} onChange={(e) => set('pctCaja')(e.target.value)} />
                <span className="mezcla">
                  <span className="mz-bx caja">
                    <span className="mz-pc">{fmt(c.pctCaja, 0)}%</span>
                    <span className="mz-lb">Con caja</span>
                    <span className="mz-mt">{money(c.montoCaja)}</span>
                  </span>
                  <span className="mz-bx deuda">
                    <span className="mz-pc">{fmt(100 - c.pctCaja, 0)}%</span>
                    <span className="mz-lb">Con deuda</span>
                    <span className="mz-mt">{money(c.montoDeuda)}</span>
                  </span>
                </span>
              </label>
              <Campo etiqueta="Servicio anual que agrega la nueva deuda" nota="Capital más intereses que hay que pagar cada año por el crédito nuevo, según el plazo y la tasa que te ofrecen." valor={d.nuevoServicio} onChange={set('nuevoServicio')} />
              {c.tocaOxigeno ? (
                <div className="alerta">
                  Estás usando {money(c.montoCaja)} de caja y solo {money(Math.max(c.cajaDisponible, 0))} están libres. La diferencia sale de la reserva operativa.
                </div>
              ) : null}
            </div>

            <div className="panel">
              <h2>Antes y después</h2>
              <table className="tabla">
                <thead>
                  <tr><th>Indicador</th><th>Antes</th><th>Después</th><th>Cambio</th></tr>
                </thead>
                <tbody>
                  <Fila nombre="Caja y bancos" antes={money(c.caja)} despues={money(c.cajaPost)} delta={c.cajaPost - c.caja} mejorSubir />
                  <Fila nombre="Caja disponible" antes={money(c.cajaDisponible)} despues={money(c.cajaDisponiblePost)} delta={c.cajaDisponiblePost - c.cajaDisponible} mejorSubir />
                  <Fila nombre="Deuda financiera" antes={money(c.deuda)} despues={money(c.deudaPost)} delta={c.deudaPost - c.deuda} />
                  <Fila nombre="Deuda neta ajustada" antes={money(c.deudaNeta)} despues={money(c.deudaNetaPost)} delta={c.deudaNetaPost - c.deudaNeta} />
                  <Fila nombre="Deuda neta ajustada / EBITDA" antes={mult(c.apalancamiento)} despues={mult(c.apalancamientoPost)} delta={c.apalancamientoPost - c.apalancamiento} />
                  <Fila nombre="Servicio de deuda" antes={money(c.servicio)} despues={money(c.servicioPost)} delta={c.servicioPost - c.servicio} />
                  <Fila nombre="DSCR" antes={mult(c.dscr)} despues={mult(c.dscrPost)} delta={c.dscrPost - c.dscr} mejorSubir />
                  <Fila nombre="Free Cash Flow neto de la nueva deuda" antes={money(c.fcf)} despues={money(c.fcfPost)} delta={c.fcfPost - c.fcf} mejorSubir />
                </tbody>
              </table>

              <div className="migra">
                <div className="mg-bl">
                  <span className="mg-lb">Apalancamiento</span>
                  <span className="mg-vl" style={{ color: color(s2.estado) }}>{mult(c.apalancamiento)}</span>
                  <span className="mg-ar">→</span>
                  <span className="mg-vl" style={{ color: color(s2p.estado) }}>{mult(c.apalancamientoPost)}</span>
                </div>
                <div className="mg-bl">
                  <span className="mg-lb">DSCR</span>
                  <span className="mg-vl" style={{ color: color(s3.estado) }}>{mult(c.dscr)}</span>
                  <span className="mg-ar">→</span>
                  <span className="mg-vl" style={{ color: color(s3p.estado) }}>{mult(c.dscrPost)}</span>
                </div>
              </div>

              <div className="veredicto" style={{ background: fondo(veredicto.estado), borderColor: color(veredicto.estado) }}>
                <div className="vr-tt" style={{ color: color(veredicto.estado) }}>{veredicto.titulo}</div>
                <p>{veredicto.texto}</p>
                <div className="vr-ch">
                  <Chip nombre="Liquidez" sem={s1p} />
                  <Chip nombre="Apalancamiento" sem={s2p} />
                  <Chip nombre="Cobertura" sem={s3p} />
                  <Chip nombre="Peso sobre FCF" sem={s4} />
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="ft">Powered by AXON B2B</footer>
    </div>
  );
}

function Derivado(p: { etiqueta: string; valor: string; origen: string; cuenta: string; nota?: string }) {
  return (
    <div className="derivado">
      <div className="dv-tp">
        <span className="campo-lb">{p.etiqueta}</span>
        <span className="dv-og">{p.origen}</span>
      </div>
      <div className="dv-vl">{p.valor}</div>
      <div className="dv-ct">{p.cuenta}</div>
      {p.nota ? <span className="campo-nt">{p.nota}</span> : null}
    </div>
  );
}

function Chip(p: { nombre: string; sem: Semaforo }) {
  return (
    <span className="chip" style={{ borderColor: color(p.sem.estado), color: color(p.sem.estado) }}>
      <i style={{ background: color(p.sem.estado) }} />
      {p.nombre}
    </span>
  );
}

function Fila(p: { nombre: string; antes: string; despues: string; delta: number; mejorSubir?: boolean }) {
  const sube = p.delta > 0.0001;
  const baja = p.delta < -0.0001;
  const bueno = p.mejorSubir ? sube : baja;
  const malo = p.mejorSubir ? baja : sube;
  const col = bueno ? T.verde : malo ? T.rojo : T.gris;
  const flecha = sube ? '▲' : baja ? '▼' : '=';
  return (
    <tr>
      <td>{p.nombre}</td>
      <td className="mono">{p.antes}</td>
      <td className="mono fuerte">{p.despues}</td>
      <td className="mono" style={{ color: col }}>{flecha} {ok(p.delta) ? fmt(Math.abs(p.delta)) : '—'}</td>
    </tr>
  );
}

function Escala(p: { valor: number; cortes: number[]; max: number; invertido?: boolean }) {
  const pos = Math.min(100, Math.max(0, (p.valor / p.max) * 100));
  const c1 = (p.cortes[0] / p.max) * 100;
  const c2 = (p.cortes[1] / p.max) * 100;
  const izq = p.invertido ? T.verde : T.rojo;
  const der = p.invertido ? T.rojo : T.verde;
  return (
    <div className="escala">
      <div className="es-mk">
        {ok(p.valor) ? (
          <span style={{ left: Math.min(96, Math.max(4, pos)) + '%' }}>
            <b>{fmt(p.valor)}x</b>
            <i />
          </span>
        ) : null}
      </div>
      <div className="es-tr">
        <span style={{ width: c1 + '%', background: izq }} />
        <span style={{ width: c2 - c1 + '%', background: T.ambar }} />
        <span style={{ width: 100 - c2 + '%', background: der }} />
      </div>
      <div className="es-lb">
        <span>0</span>
        <span>{fmt(p.cortes[0], 1)}x</span>
        <span>{fmt(p.cortes[1], 1)}x</span>
        <span>{fmt(p.max, 1)}x</span>
      </div>
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');
.app *, .app *::before, .app *::after { box-sizing: border-box; }
.app { background:${T.papel}; color:${T.tinta}; font-family:Inter,system-ui,-apple-system,sans-serif; min-height:100vh; -webkit-font-smoothing:antialiased; }
.app h1,.app h2 { font-family:'Space Grotesk',Inter,sans-serif; margin:0; letter-spacing:-0.02em; }
.mono,.app input,.res-vl,.ci-vl,.mg-vl,.fo-rw b { font-family:'JetBrains Mono',ui-monospace,monospace; font-variant-numeric:tabular-nums; }

.hd { background:${T.tinta}; color:${T.papel}; padding:20px 28px; }
.hd-in { max-width:1180px; margin:0 auto; display:flex; align-items:flex-end; justify-content:space-between; gap:24px; flex-wrap:wrap; }
.hd-lf { display:flex; align-items:center; gap:20px; }
.hd-logo { height:44px; width:auto; display:block; }
.hd-sep { width:1px; align-self:stretch; background:rgba(255,255,255,.16); }
.hd-ey { font-size:11px; letter-spacing:.18em; text-transform:uppercase; color:${T.lima}; font-weight:600; }
.hd h1 { font-size:30px; margin-top:6px; }
.hd-rt { display:flex; align-items:center; gap:14px; }
.btn { background:transparent; border:1px solid #3A3A38; color:${T.papel}; padding:8px 14px; border-radius:2px; font:inherit; font-size:12px; cursor:pointer; }
.btn:hover { border-color:${T.lima}; color:${T.lima}; }

.cinta { max-width:1180px; margin:0 auto; padding:0 28px; display:grid; grid-template-columns:repeat(5,1fr); gap:0; background:${T.blanco}; border-bottom:1px solid ${T.linea}; }
.ci-it { background:transparent; border:0; border-bottom:2px solid transparent; text-align:left; padding:14px 12px; cursor:pointer; display:flex; flex-direction:column; gap:3px; font:inherit; border-right:1px solid ${T.linea}; }
.ci-it:last-child { border-right:0; }
.ci-it:hover { background:#FAFAF7; }
.ci-nm { font-size:10px; color:#B3B2AB; font-weight:700; }
.ci-kb { font-size:11px; color:${T.gris}; text-transform:uppercase; letter-spacing:.06em; }
.ci-vl { font-size:16px; font-weight:700; display:flex; align-items:center; gap:6px; }
.ci-vl i, .res-sm i, .chip i { width:7px; height:7px; border-radius:50%; display:inline-block; flex:none; }

.tabs { max-width:1180px; margin:0 auto; padding:16px 28px 0; display:flex; gap:8px; flex-wrap:wrap; }
.tb { display:flex; align-items:center; gap:10px; background:${T.blanco}; border:1px solid ${T.linea}; border-radius:2px; padding:10px 14px; cursor:pointer; font:inherit; color:${T.gris}; }
.tb:hover { border-color:#C9C7BE; }
.tb.on { background:${T.tinta}; border-color:${T.tinta}; color:${T.papel}; }
.tb.on .tb-nm { color:${T.lima}; }
.tb-nm { font-family:'JetBrains Mono',monospace; font-size:11px; font-weight:700; color:#B3B2AB; }
.tb-tx { display:flex; flex-direction:column; line-height:1.25; text-align:left; }
.tb-tx b { font-size:13px; font-weight:600; }
.tb-tx em { font-style:normal; font-size:10px; text-transform:uppercase; letter-spacing:.08em; opacity:.7; }

.main { max-width:1180px; margin:0 auto; padding:20px 28px 40px; }
.mapa { display:grid; gap:9px; }
.mapa-it { display:flex; align-items:center; gap:14px; text-align:left; background:${T.blanco}; border:1px solid ${T.linea}; border-radius:2px; padding:13px 16px; cursor:pointer; font:inherit; }
.mapa-it:hover { border-color:${T.tinta}; }
.mapa-it:hover .mp-ar { color:${T.tinta}; }
.mp-nm { width:30px; height:30px; flex:none; display:flex; align-items:center; justify-content:center; background:${T.tinta}; color:${T.lima}; font-family:'JetBrains Mono',ui-monospace,monospace; font-size:13px; font-weight:700; border-radius:2px; }
.mp-tx { display:flex; flex-direction:column; gap:3px; }
.mp-tx b { font-size:14.5px; font-weight:600; line-height:1.35; }
.mp-tx span { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:11.5px; color:${T.gris}; }
.mp-ar { margin-left:auto; color:#B3B2AB; font-size:16px; }

.pregunta { font-family:'Space Grotesk',sans-serif; font-size:19px; font-weight:500; padding:14px 0 18px; border-bottom:1px solid ${T.linea}; margin-bottom:20px; display:flex; flex-direction:column; gap:7px; }
.pr-tt { display:block; max-width:74ch; line-height:1.4; }
.pr-ex { font-family:Inter,sans-serif; font-size:13.5px; font-weight:400; color:#33322E; line-height:1.65; max-width:88ch; display:flex; flex-direction:column; gap:8px; }
.sigla { font-family:Inter,sans-serif; font-size:12px; font-weight:400; color:${T.gris}; line-height:1.5; border-left:2px solid ${T.lima}; padding-left:10px; }
.grid { display:grid; grid-template-columns:minmax(280px,1fr) 1.35fr; gap:20px; align-items:start; }
.panel { background:${T.blanco}; border:1px solid ${T.linea}; border-radius:3px; padding:20px; }
.panel h2 { font-size:12px; text-transform:uppercase; letter-spacing:.12em; color:${T.gris}; margin-bottom:16px; }

.campo { display:block; margin-bottom:16px; }
.campo-lb { display:block; font-size:13px; font-weight:600; margin-bottom:6px; }
.campo-in { display:flex; align-items:stretch; border:1px solid ${T.linea}; border-radius:2px; overflow:hidden; }
.campo-in:focus-within { border-color:${T.tinta}; box-shadow:0 0 0 3px rgba(211,255,0,.45); }
.campo-in.con-signo input { padding-left:2px; }
.campo-pf { display:flex; align-items:center; padding:0 2px 0 12px; font-family:'JetBrains Mono',ui-monospace,monospace; font-size:16px; font-weight:700; color:${T.gris}; background:${T.blanco}; }
.campo-in input { flex:1; border:0; padding:10px 12px; font-size:16px; font-weight:700; background:${T.blanco}; color:${T.tinta}; min-width:0; }
.campo-in input:focus { outline:none; }
.campo-un { display:flex; align-items:center; padding:0 12px; background:#F7F6F1; border-left:1px solid ${T.linea}; font-size:12px; color:${T.gris}; }
.campo-nt { display:block; font-size:11.5px; color:${T.gris}; margin-top:6px; line-height:1.45; }

.toggle, .atajos { margin-bottom:16px; }
.derivado { margin-bottom:16px; }
.dv-tp { display:flex; align-items:center; justify-content:space-between; gap:10px; }
.dv-og { font-size:9.5px; text-transform:uppercase; letter-spacing:.1em; font-weight:700; color:${T.verde}; background:${T.verdeBg}; border:1px solid ${T.verde}; border-radius:20px; padding:2px 9px; }
.dv-vl { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:20px; font-weight:700; color:${T.verde}; background:${T.verdeBg}; border:1px solid ${T.verde}; border-left-width:3px; border-radius:2px; padding:9px 13px; }
.dv-ct { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:11px; color:${T.verde}; margin-top:5px; }
.dg-rw.liga span { color:${T.verde}; }
.dg-rw.liga em { color:${T.verde}; background:${T.verdeBg}; border-radius:20px; padding:2px 7px; }
.dg-rw.liga b { color:${T.verde}; }

.atajos { margin-top:-8px; }
.desglose { margin-bottom:16px; }
.dg { border:1px solid ${T.linea}; border-radius:2px; margin-top:10px; }
.dg-rw { display:flex; justify-content:space-between; align-items:baseline; gap:12px; padding:11px 14px; font-size:13px; border-bottom:1px solid #F0EEE7; }
.dg-rw span { color:${T.gris}; }
.dg-rw em { font-style:normal; font-size:10px; text-transform:uppercase; letter-spacing:.08em; color:#B3B2AB; margin-left:6px; }
.dg-rw b { font-family:'JetBrains Mono',ui-monospace,monospace; }
.dg-ed { padding:14px 14px 0; background:#FAFAF7; border-bottom:1px solid #F0EEE7; }
.dg-tt { display:flex; justify-content:space-between; align-items:baseline; gap:12px; padding:12px 14px; font-size:13px; font-weight:600; background:${T.blanco}; }
.dg-tt b { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:17px; }
.dg .tg-bt { padding:0 14px 12px; }
.enlace { display:block; font-size:11.5px; line-height:1.5; color:${T.gris}; border-left:2px solid ${T.lima}; padding-left:10px; }
.atajos .campo-nt { margin-bottom:6px; }
.tg-bt { display:flex; gap:6px; flex-wrap:wrap; }
.tg-bt button { flex:1; min-width:130px; padding:9px 10px; border:1px solid ${T.linea}; background:${T.blanco}; border-radius:2px; font:inherit; font-size:12px; cursor:pointer; color:${T.gris}; }
.tg-bt button.on { background:${T.tinta}; color:${T.papel}; border-color:${T.tinta}; }

.slider { width:100%; accent-color:${T.tinta}; margin:4px 0; }
.mezcla { display:flex; gap:10px; margin-top:10px; }
.mz-bx { flex:1; display:flex; flex-direction:column; gap:2px; border:1px solid ${T.linea}; border-left-width:3px; border-radius:2px; padding:11px 13px; background:${T.blanco}; }
.mz-bx.caja { border-left-color:${T.verde}; }
.mz-bx.deuda { border-left-color:${T.tinta}; }
.mz-pc { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:26px; font-weight:700; line-height:1.05; }
.mz-bx.caja .mz-pc { color:${T.verde}; }
.mz-lb { font-size:10.5px; text-transform:uppercase; letter-spacing:.1em; color:${T.gris}; }
.mz-mt { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:13px; font-weight:700; margin-top:2px; }

.formula { border:1px solid ${T.linea}; border-radius:2px; margin-bottom:18px; }
.fo-tt { font-size:10px; letter-spacing:.14em; text-transform:uppercase; color:${T.gris}; padding:9px 14px; border-bottom:1px solid ${T.linea}; background:#FAFAF7; }
.fo-fx { padding:12px 14px; font-size:13.5px; font-weight:600; border-bottom:1px solid ${T.linea}; }
.fo-ps { padding:4px 0; }
.fo-rw { display:flex; justify-content:space-between; gap:16px; padding:8px 14px; font-size:13px; border-bottom:1px dashed #EDEBE3; }
.fo-rw:last-child { border-bottom:0; }
.fo-rw span { color:${T.gris}; }
.fo-rw b { font-size:13.5px; }
.fo-rw:last-child b { font-size:15px; }

.barra { margin-bottom:18px; }
.ba-tr { display:flex; height:12px; border-radius:2px; overflow:hidden; background:#EDEBE3; }
.ba-lg { display:flex; gap:18px; flex-wrap:wrap; margin-top:8px; font-size:11.5px; color:${T.gris}; }
.ba-lg span { display:flex; align-items:center; gap:6px; }
.ba-lg i { width:7px; height:7px; border-radius:50%; }

.escala { margin-bottom:18px; }
.es-tr { display:flex; height:10px; border-radius:2px; overflow:hidden; }
.es-mk { position:relative; height:30px; }
.es-mk > span { position:absolute; bottom:0; transform:translateX(-50%); display:flex; flex-direction:column; align-items:center; }
.es-mk b { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:11.5px; font-weight:700; background:${T.tinta}; color:${T.papel}; padding:3px 8px; border-radius:2px; white-space:nowrap; }
.es-mk i { width:0; height:0; border-left:5px solid transparent; border-right:5px solid transparent; border-top:6px solid ${T.tinta}; }
.es-lb { display:flex; justify-content:space-between; font-size:10.5px; color:${T.gris}; margin-top:6px; font-family:'JetBrains Mono',monospace; }

.resultado { border:1px solid; border-left-width:4px; border-radius:2px; padding:16px 18px; }
.res-top { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; }
.res-tt { font-size:12px; text-transform:uppercase; letter-spacing:.1em; color:${T.gris}; }
.res-sm { font-size:12px; font-weight:600; display:flex; align-items:center; gap:6px; }
.res-vl { font-size:38px; font-weight:700; line-height:1.1; margin:8px 0 6px; }
.res-lc { margin:0; font-size:13.5px; line-height:1.55; color:#33322E; }

.nota { margin-top:14px; font-size:12px; line-height:1.55; color:${T.gris}; border-left:2px solid ${T.lima}; padding-left:12px; }
.alerta { border:1px solid ${T.rojo}; background:${T.rojoBg}; color:${T.rojo}; padding:12px 14px; border-radius:2px; font-size:12.5px; line-height:1.5; }

.tabla { width:100%; border-collapse:collapse; font-size:13px; }
.tabla th { text-align:right; font-size:10.5px; text-transform:uppercase; letter-spacing:.1em; color:${T.gris}; padding:0 0 8px; border-bottom:1px solid ${T.linea}; font-weight:600; }
.tabla th:first-child { text-align:left; }
.tabla td { padding:9px 0; border-bottom:1px solid #F0EEE7; text-align:right; }
.tabla td:first-child { text-align:left; color:${T.gris}; }
.tabla .fuerte { font-weight:700; }

.migra { display:flex; gap:12px; flex-wrap:wrap; margin:18px 0; }
.mg-bl { flex:1; min-width:200px; border:1px solid ${T.linea}; border-radius:2px; padding:12px 14px; display:flex; align-items:center; gap:10px; }
.mg-lb { font-size:11px; text-transform:uppercase; letter-spacing:.08em; color:${T.gris}; flex:1; }
.mg-vl { font-size:19px; font-weight:700; }
.mg-ar { color:#B3B2AB; }

.veredicto { border:1px solid; border-left-width:4px; border-radius:2px; padding:16px 18px; }
.vr-tt { font-family:'Space Grotesk',sans-serif; font-size:19px; font-weight:700; }
.veredicto p { margin:6px 0 12px; font-size:13.5px; line-height:1.55; color:#33322E; }
.vr-ch { display:flex; gap:8px; flex-wrap:wrap; }
.chip { display:flex; align-items:center; gap:6px; border:1px solid; border-radius:20px; padding:4px 11px; font-size:11.5px; font-weight:600; background:${T.blanco}; }

.ft { border-top:1px solid ${T.linea}; padding:18px 28px; text-align:center; font-size:11px; letter-spacing:.14em; text-transform:uppercase; color:${T.gris}; }

@media (max-width: 900px) {
  .grid { grid-template-columns:1fr; }
  .cinta { grid-template-columns:repeat(2,1fr); }
  .ci-it { border-bottom:1px solid ${T.linea}; }
  .hd h1 { font-size:24px; }
  .hd-lf { gap:14px; }
  .hd-logo { height:34px; }
  .hd-sep { display:none; }
}
@media (prefers-reduced-motion: reduce) { .app * { transition:none !important; animation:none !important; } }
`;
