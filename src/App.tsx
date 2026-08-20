import { useState } from 'react';

/* ============================================================
   EVALUACIÓN DE INVERSIÓN — 5 preguntas financieras
   Powered by AXON B2B
   ============================================================ */

type Semaforo = { estado: string; etiqueta: string };
type Vigente = { id: number; nombre: string; saldo: string; tasa: string; plazo: string };
type Calc = ReturnType<typeof calcular>;
type AmortPeriodo = { n: number; anio: number; gracia: boolean; saldoIni: number; interes: number; capital: number; pago: number; saldoFin: number };
type AmortAnio = { anio: number; saldoIni: number; capital: number; interes: number; pago: number; saldoFin: number; gracia: boolean };
type Datos = {
  caja: string; gastosMes: string; meses: string;
  ebitda: string;
  capital: string; intereses: string; flujoServicio: string; impuestos: string; deltaCT: string; flujoAuto: string;
  flujoOperativo: string; capex: string; inversion: string;
  pctCaja: string; nuevoServicio: string;
  credMonto: string; credTasa: string; credPlazo: string; credFrec: string; credGracia: string; credSistema: string;
  credTipo: string; credLiga: string; credAnio: string; credMontoAuto: string;
  otrosAuto: string;
};

/* Escenario de demostración: distribuidora sana que vende $50,000,000 al año
   con 7% de EBITDA ($3,500,000). Todas las cifras van en pesos.            */
const SIMULACION = {
  caja: '4800000', gastosMes: '1400000', meses: '2',
  ebitda: '3500000',
  capital: '450000', intereses: '414000', flujoServicio: '2250000', impuestos: '600000', deltaCT: '250000', flujoAuto: 'si',
  flujoOperativo: '2650000', capex: '400000', inversion: '2400000',
  pctCaja: '45', nuevoServicio: '450000',
  credMonto: '1320000', credTasa: '15.5', credPlazo: '5', credFrec: '12', credGracia: '0', credSistema: 'insoluto',
  credTipo: 'nuevo', credLiga: 'si', credAnio: '1', credMontoAuto: 'si',
  otrosAuto: 'si',
};

const VACIO = {
  caja: '0', gastosMes: '0', meses: '0',
  ebitda: '0',
  capital: '0', intereses: '0', flujoServicio: '0', impuestos: '0', deltaCT: '0', flujoAuto: 'si',
  flujoOperativo: '0', capex: '0', inversion: '0',
  pctCaja: '0', nuevoServicio: '0',
  credMonto: '0', credTasa: '0', credPlazo: '0', credFrec: '12', credGracia: '0', credSistema: 'insoluto',
  credTipo: 'nuevo', credLiga: 'no', credAnio: '1', credMontoAuto: 'si',
  otrosAuto: 'si',
};

/* créditos que la empresa ya tiene contratados (vista Créditos vigentes) */
const VIGENTES_SIMULACION = [
  { id: 1, nombre: 'Crédito simple · capital de trabajo', saldo: '2400000', tasa: '13.5', plazo: '8' },
  { id: 2, nombre: 'Arrendamiento de dos camionetas de reparto', saldo: '600000', tasa: '15', plazo: '4' },
];
const VIGENTE_NUEVO = { nombre: '', saldo: '0', tasa: '0', plazo: '0' };

const T = {
  tinta: '#0B0B0C',
  papel: '#F4F3EE',
  blanco: '#FFFFFF',
  linea: '#E2E0D8',
  gris: '#6B6A64',
  lima: '#D3FF00', limaTexto: '#A8CC00',
  verde: '#14803C', verdeBg: '#ECF7F0',
  ambar: '#B45309', ambarBg: '#FDF3E3',
  rojo: '#B42318', rojoBg: '#FDECEA',
  neutro: '#6B6A64', neutroBg: '#F0EFE9',
  azul: '#1D4ED8', azulBg: '#EEF3FE',
};

const num = (s: string) => {
  const x = parseFloat(String(s).replace(/[, $]/g, ''));
  return isFinite(x) ? x : 0;
};
const ok = (x: number) => isFinite(x) && !isNaN(x);
const fmt = (x: number, dec = 2) =>
  ok(x) ? x.toLocaleString('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : '—';
const money = (x: number) => (ok(x) ? '$' + fmt(x, 0) : '—');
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
function calcular(d: Datos, vigentes: Vigente[]) {
  /* la mezcla caja/deuda de la pestaña 05 se resuelve primero: por default
     es la que define el monto del crédito de la pestaña 06                */
  const inversion = num(d.inversion);
  const pctCaja = Math.min(100, Math.max(0, num(d.pctCaja)));
  const montoCaja = (inversion * pctCaja) / 100;
  const montoDeuda = inversion - montoCaja;

  /* ---- crédito bancario: tabla de amortización ----
     insoluto = capital constante, interés sobre saldo, pago decreciente
     fijo     = sistema francés, pago constante                          */
  const credSistema = d.credSistema === 'fijo' ? 'fijo' : 'insoluto';
  const credTipo = d.credTipo === 'vigente' ? 'vigente' : 'nuevo';
  const credMontoCapturado = num(d.credMonto);
  /* el automático solo aplica al crédito nuevo: uno vigente no financia esta inversión */
  const credMontoAuto = d.credMontoAuto !== 'no' && credTipo === 'nuevo';
  const credMonto = credMontoAuto ? montoDeuda : credMontoCapturado;
  const credTasa = num(d.credTasa) / 100;
  const credPlazo = num(d.credPlazo);
  const credFrec = Math.max(1, Math.round(num(d.credFrec)));
  const nTotal = Math.min(600, Math.max(0, Math.round(credPlazo * credFrec)));
  const credGracia = Math.min(nTotal, Math.max(0, Math.round(num(d.credGracia))));
  const iPer = credTasa / credFrec;
  const nAmort = nTotal - credGracia;
  const capitalPeriodo = nAmort > 0 && credMonto > 0 ? credMonto / nAmort : 0;
  const pagoFijo =
    nAmort <= 0 || credMonto <= 0
      ? 0
      : iPer > 0
      ? (credMonto * iPer) / (1 - Math.pow(1 + iPer, -nAmort))
      : capitalPeriodo;

  const amortPeriodos: AmortPeriodo[] = [];
  let saldo = credMonto;
  for (let k = 1; k <= nTotal && credMonto > 0; k++) {
    const enGracia = k <= credGracia;
    const interes = saldo * iPer;
    let capital = enGracia ? 0 : credSistema === 'fijo' ? pagoFijo - interes : capitalPeriodo;
    capital = Math.min(capital, saldo);
    if (k === nTotal) capital = saldo;
    if (capital < 0) capital = 0;
    const pago = capital + interes;
    const saldoIni = saldo;
    saldo = Math.max(0, saldo - capital);
    amortPeriodos.push({ n: k, anio: Math.ceil(k / credFrec), gracia: enGracia, saldoIni, interes, capital, pago, saldoFin: saldo });
  }

  const amortAnios: AmortAnio[] = [];
  amortPeriodos.forEach((p) => {
    let a = amortAnios[p.anio - 1];
    if (!a) {
      a = { anio: p.anio, saldoIni: p.saldoIni, capital: 0, interes: 0, pago: 0, saldoFin: 0, gracia: true };
      amortAnios[p.anio - 1] = a;
    }
    a.capital += p.capital;
    a.interes += p.interes;
    a.pago += p.pago;
    a.saldoFin = p.saldoFin;
    if (!p.gracia) a.gracia = false;
  });

  const primerPago = amortPeriodos.length ? amortPeriodos[0].pago : 0;
  const ultimoPago = amortPeriodos.length ? amortPeriodos[amortPeriodos.length - 1].pago : 0;
  const servicioCredito = amortAnios.length ? amortAnios[0].pago : 0;
  const interesTotal = amortPeriodos.reduce((a, p) => a + p.interes, 0);
  const pagoTotal = amortPeriodos.reduce((a, p) => a + p.pago, 0);
  const servicioMaximo = amortAnios.reduce((a, x) => Math.max(a, x.pago), 0);

  /* ---- año de la tabla que alimenta las pestañas ---- */
  const hayTabla = amortAnios.length > 0;
  const credAnio = hayTabla ? Math.min(amortAnios.length, Math.max(1, Math.round(num(d.credAnio) || 1))) : 0;
  const filaAnio = hayTabla ? amortAnios[credAnio - 1] : null;
  const saldoCredito = filaAnio ? filaAnio.saldoIni : 0;
  const capitalCredito = filaAnio ? filaAnio.capital : 0;
  const interesCredito = filaAnio ? filaAnio.interes : 0;
  const servicioCreditoAnio = filaAnio ? filaAnio.pago : 0;

  const liga = d.credLiga === 'si' && hayTabla;
  const ligaVigente = liga && credTipo === 'vigente';
  const ligaNueva = liga && credTipo === 'nuevo';

  const caja = num(d.caja);
  const gastosMes = num(d.gastosMes);
  const meses = num(d.meses);
  const cajaMinima = gastosMes * meses;
  const cajaDisponible = caja - cajaMinima;

  /* pestaña 02: la deuda financiera se arma con el saldo pendiente del crédito
     de la tabla más los otros créditos que la empresa ya traiga                */
  const filasVigentes = vigentes.map((v) => {
    const saldo = num(v.saldo);
    const tasa = num(v.tasa);
    const plazo = num(v.plazo);
    const interes = saldo * (tasa / 100);
    const capital = plazo > 0 ? saldo / plazo : 0;
    return { id: v.id, nombre: v.nombre, saldo, tasa, plazo, interes, capital, servicio: capital + interes };
  });
  const hayOtros = filasVigentes.length > 0;
  const otrosCreditos = filasVigentes.reduce((a, v) => a + v.saldo, 0);
  const deudaCapturada = otrosCreditos;
  const deuda = otrosCreditos + (ligaVigente ? saldoCredito : 0);
  const ebitda = num(d.ebitda);
  const baseCaja = Math.max(cajaDisponible, 0);
  const deudaNeta = deuda - baseCaja;
  const apalancamiento = ebitda > 0 ? deudaNeta / ebitda : NaN;

  /* pestaña 03: capital e intereses del año salen de la tabla */
  /* el saldo de los otros créditos (pestaña 02) y su servicio anual (pestaña 03)
     son la misma deuda vista de dos maneras: con tasa y plazo restante, uno sale del otro */
  const otrosAuto = d.otrosAuto !== 'no';
  const otrosInteresCalc = filasVigentes.reduce((a, v) => a + v.interes, 0);
  const otrosCapitalCalc = filasVigentes.reduce((a, v) => a + v.capital, 0);
  const otrosServicioCalc = otrosCapitalCalc + otrosInteresCalc;
  const capitalCapturado = otrosAuto ? otrosCapitalCalc : num(d.capital);
  const interesesCapturados = otrosAuto ? otrosInteresCalc : num(d.intereses);
  const otrosServicio = capitalCapturado + interesesCapturados;
  const capital = capitalCapturado + (ligaVigente ? capitalCredito : 0);
  const intereses = interesesCapturados + (ligaVigente ? interesCredito : 0);
  const servicio = capital + intereses;

  const impuestos = num(d.impuestos);
  const deltaCT = num(d.deltaCT);
  const capex = num(d.capex);
  const flujoCalculado = ebitda - impuestos - deltaCT - capex;
  const flujoServicio = d.flujoAuto === 'no' ? num(d.flujoServicio) : flujoCalculado;
  const dscr = servicio > 0 ? flujoServicio / servicio : NaN;

  const flujoOperativo = num(d.flujoOperativo);
  const fcf = flujoOperativo - capex;
  const peso = fcf > 0 ? inversion / fcf : NaN;

  const cajaPost = caja - montoCaja;
  const cajaDisponiblePost = cajaPost - cajaMinima;
  const deudaPost = deuda + montoDeuda;
  const basePost = baseCaja - montoCaja;
  const deudaNetaPost = deudaPost - basePost;
  const apalancamientoPost = ebitda > 0 ? deudaNetaPost / ebitda : NaN;

  /* pestaña 05: el servicio de la nueva deuda sale del año elegido de la tabla */
  const nuevoServicioCapturado = num(d.nuevoServicio);
  const nuevoServicio = ligaNueva ? servicioCreditoAnio : nuevoServicioCapturado;
  const servicioPost = servicio + nuevoServicio;
  const dscrPost = servicioPost > 0 ? flujoServicio / servicioPost : NaN;
  const fcfPost = fcf - nuevoServicio;

  const tocaOxigeno = montoCaja > cajaDisponible + 0.0001;

  /* punto de equilibrio del deslizador: % máximo con caja que deja la liquidez en verde.
     La caja disponible después de invertir es caja − (inversión × pct) − caja mínima,
     así que se vuelve cero exactamente en pct = caja disponible ÷ inversión.          */
  const hayEquilibrio = inversion > 0 && cajaDisponible > 0;
  const pctEquilibrio = hayEquilibrio ? Math.min(100, (cajaDisponible / inversion) * 100) : inversion > 0 ? 0 : NaN;
  const pctSeguro = ok(pctEquilibrio) ? Math.max(0, Math.ceil(pctEquilibrio / 5) * 5 - 5) : 0;
  const equilibrioFuera = ok(pctEquilibrio) && pctEquilibrio >= 100;
  const dscrCredito = servicio + servicioCreditoAnio > 0 ? flujoServicio / (servicio + servicioCreditoAnio) : NaN;

  /* proyección año por año del crédito nuevo, ya hecha la inversión */
  const proyeccion = amortAnios.map((a) => {
    const deudaAnio = deuda + a.saldoIni;
    const deudaNetaAnio = deudaAnio - basePost;
    const apalancamientoAnio = ebitda > 0 ? deudaNetaAnio / ebitda : NaN;
    const servicioAnio = servicio + a.pago;
    const dscrAnio = servicioAnio > 0 ? flujoServicio / servicioAnio : NaN;
    return {
      anio: a.anio, saldo: a.saldoIni, capital: a.capital, interes: a.interes, pago: a.pago,
      deudaNeta: deudaNetaAnio, apalancamiento: apalancamientoAnio, servicio: servicioAnio, dscr: dscrAnio,
    };
  });

  return {
    caja, gastosMes, meses, cajaMinima, cajaDisponible,
    hayOtros, otrosCreditos, deudaCapturada, deuda, ebitda,
    filasVigentes, otrosAuto, otrosInteresCalc, otrosCapitalCalc, otrosServicioCalc, otrosServicio, baseCaja, basePost, deudaNeta, apalancamiento,
    capitalCapturado, interesesCapturados, capital, intereses, servicio,
    impuestos, deltaCT, flujoCalculado, flujoServicio, dscr,
    flujoOperativo, capex, fcf, inversion, peso,
    pctCaja, montoCaja, montoDeuda,
    cajaPost, cajaDisponiblePost, deudaPost, deudaNetaPost, apalancamientoPost,
    nuevoServicioCapturado, nuevoServicio, servicioPost, dscrPost, fcfPost, tocaOxigeno,
    hayEquilibrio, pctEquilibrio, pctSeguro, equilibrioFuera,
    credSistema, credTipo, credMonto, credMontoAuto, credMontoCapturado, credTasa, credPlazo, credFrec, credGracia, nTotal, iPer, pagoFijo, capitalPeriodo,
    primerPago, ultimoPago,
    amortPeriodos, amortAnios, servicioCredito, interesTotal, pagoTotal, servicioMaximo, dscrCredito,
    hayTabla, credAnio, filaAnio, saldoCredito, capitalCredito, interesCredito, servicioCreditoAnio,
    liga, ligaVigente, ligaNueva, proyeccion,
  };
}

type Calculo = ReturnType<typeof calcular>;

/* ---------------- explicación de cada bandera del veredicto ---------------- */
function explicar(clave: string, c: Calc, sem: Semaforo) {
  const sinDato = sem.estado === 'neutro';

  if (clave === 'liquidez') {
    const falta = Math.max(0, -c.cajaDisponiblePost);
    const sinCaptura = c.caja === 0 && c.cajaMinima === 0 && c.inversion === 0;
    const noAlcanzaNiEnganche = c.cajaPost < 0;
    return {
      titulo: 'Liquidez',
      subtitulo: 'Caja disponible después de invertir',
      valor: money(c.cajaDisponiblePost),
      formula: 'Caja disponible después de invertir = (Caja y bancos − Recursos propios usados) − Caja mínima operativa',
      pasos: [
        ['Caja y bancos hoy', money(c.caja)],
        ['− Recursos propios que pone la inversión', money(c.montoCaja)],
        ['= Caja después de invertir', money(c.cajaPost)],
        ['− Caja mínima operativa (' + money(c.gastosMes) + ' × ' + fmt(c.meses, 1) + ' meses)', money(c.cajaMinima)],
        ['= Caja disponible después de invertir', money(c.cajaDisponiblePost)],
      ],
      criterios: [
        { estado: 'verde', rango: 'Mayor que cero', texto: 'Queda efectivo libre por encima de la reserva que la operación necesita.' },
        { estado: 'rojo', rango: 'Cero o menos', texto: 'La inversión se come la reserva operativa: se financia con el oxígeno del negocio.' },
      ],
      porque: sinCaptura
        ? 'Todavía no hay nada capturado: la caja, los gastos de operación y la inversión están en cero. El indicador sale rojo por falta de datos, no porque la empresa esté seca. Empieza por la pestaña 01.'
        : sem.estado === 'verde'
        ? 'Después de poner ' + money(c.montoCaja) + ' de recursos propios, a la empresa le quedan ' + money(c.cajaPost) + ' en el banco. La operación necesita ' + money(c.cajaMinima) + ' para cubrir nómina, proveedores, renta e impuestos durante ' + fmt(c.meses, 1) + ' meses, así que todavía sobran ' + money(c.cajaDisponiblePost) + ' libres. La inversión cabe sin tocar el oxígeno del negocio.'
        : noAlcanzaNiEnganche
        ? 'La inversión pide ' + money(c.montoCaja) + ' de recursos propios y la empresa solo tiene ' + money(c.caja) + ' en el banco. Faltan ' + money(-c.cajaPost) + ' nada más para juntar la parte que no financia el banco, y eso sin tocar todavía la reserva de ' + money(c.cajaMinima) + ' que la operación necesita para seguir funcionando. Con estos números la inversión no es financiable como está planteada.'
        : 'Después de poner ' + money(c.montoCaja) + ' de recursos propios, a la empresa le quedan ' + money(c.cajaPost) + ' en el banco, pero la operación necesita ' + money(c.cajaMinima) + ' solo para seguir funcionando ' + fmt(c.meses, 1) + ' meses. Faltan ' + money(falta) + '. En los hechos, el proyecto se estaría pagando con el dinero de la nómina y los proveedores: si un cliente se atrasa o las ventas caen un mes, no hay colchón.',
      quehacer:
        sem.estado === 'verde' || sinCaptura
          ? ''
          : 'Baja el porcentaje financiado con caja (hoy ' + fmt(c.pctCaja, 0) + '%) para que el banco cubra una parte mayor, reduce el monto de la inversión, o hazla por etapas. También puedes revisar los meses de reserva de la pestaña 01 si la dirección considera que ' + fmt(c.meses, 1) + ' meses es demasiado conservador.',
    };
  }

  if (clave === 'apalancamiento') {
    return {
      titulo: 'Apalancamiento',
      subtitulo: 'Deuda neta ajustada / EBITDA después de invertir',
      valor: mult(c.apalancamientoPost),
      formula: 'Apalancamiento = (Deuda financiera después de invertir − Caja disponible que queda) ÷ EBITDA anual',
      pasos: [
        ['Deuda financiera después de invertir', money(c.deudaPost)],
        ['− Caja disponible que queda', money(c.basePost)],
        ['= Deuda neta ajustada', money(c.deudaNetaPost)],
        ['÷ EBITDA anual', money(c.ebitda)],
        ['= Apalancamiento', mult(c.apalancamientoPost)],
      ],
      criterios: [
        { estado: 'verde', rango: 'Menos de 1.5x', texto: 'Hay margen para asumir más deuda si aparece otra oportunidad.' },
        { estado: 'ambar', rango: 'De 1.5x a 2.5x', texto: 'Margen limitado: el banco empieza a pedir garantías y condiciones.' },
        { estado: 'rojo', rango: 'Más de 2.5x', texto: 'Sin margen: la deuda pesa demasiado frente a lo que genera el negocio.' },
      ],
      porque: sinDato
        ? 'No se puede calcular porque el EBITDA anual está en cero. Captúralo en la pestaña 02 para medir la deuda contra lo que genera el negocio.'
        : c.deudaNetaPost <= 0
        ? 'Aun después de invertir, a la empresa le queda más caja disponible (' + money(c.basePost) + ') que deuda financiera (' + money(c.deudaPost) + '). No hay deuda neta: hay una posición de caja neta de ' + money(-c.deudaNetaPost) + '. Por eso el múltiplo sale negativo, y lo que quiere decir es que la empresa podría liquidar toda su deuda hoy mismo y todavía le sobraría efectivo.'
        : 'Ya hecha la inversión, la empresa debe ' + money(c.deudaNetaPost) + ' netos de la caja que le queda, y genera ' + money(c.ebitda) + ' de EBITDA al año. Le tomaría ' + fmt(c.apalancamientoPost) + ' años de EBITDA completo —sin pagar impuestos, sin reinvertir y sin repartir un peso— liquidar esa deuda. ' +
          (sem.estado === 'verde'
            ? 'Está por debajo de 1.5x, así que la empresa conserva capacidad de endeudarse otra vez.'
            : sem.estado === 'ambar'
            ? 'Está entre 1.5x y 2.5x: la empresa aguanta, pero ya casi no le queda espacio para pedir más crédito y el banco lo va a notar.'
            : 'Está arriba de 2.5x, el nivel donde la banca normalmente deja de prestar o encarece mucho la tasa.'),
      quehacer:
        sem.estado === 'verde' || sinDato
          ? ''
          : 'Sube el porcentaje financiado con caja para pedir menos crédito, reduce el monto de la inversión, o divide el proyecto en etapas para que la deuda entre poco a poco. En la vista de Crédito bancario puedes ver cómo baja el múltiplo conforme amortizas.',
    };
  }

  if (clave === 'cobertura') {
    const falta = Math.max(0, c.servicioPost - c.flujoServicio);
    const margen = ok(c.dscrPost) && c.dscrPost > 1 ? (1 - 1 / c.dscrPost) * 100 : 0;
    return {
      titulo: 'Cobertura',
      subtitulo: 'DSCR después de invertir',
      valor: mult(c.dscrPost),
      formula: 'DSCR = Flujo disponible ÷ Servicio anual de deuda después de invertir',
      pasos: [
        ['Flujo disponible para servicio de deuda', money(c.flujoServicio)],
        ['Servicio que la empresa ya paga hoy', money(c.servicio)],
        ['+ Servicio de la nueva deuda', money(c.nuevoServicio)],
        ['= Servicio total después de invertir', money(c.servicioPost)],
        ['= Cobertura', mult(c.dscrPost)],
      ],
      criterios: [
        { estado: 'verde', rango: 'Más de 1.5x', texto: 'Sobra flujo: aguanta un mal año sin dejar de pagarle al banco.' },
        { estado: 'ambar', rango: 'De 1.2x a 1.5x', texto: 'Alcanza, pero sin margen de error.' },
        { estado: 'rojo', rango: 'Menos de 1.2x', texto: 'El flujo no cubre el pago: hay que refinanciar o meter dinero.' },
      ],
      porque: sinDato
        ? 'No se puede calcular porque el servicio de deuda después de invertir está en cero. Captura el capital y los intereses en la pestaña 03, o liga la tabla de amortización.'
        : 'La empresa genera ' + money(c.flujoServicio) + ' al año para pagar deuda y, ya con el crédito nuevo, tiene que pagar ' + money(c.servicioPost) + ' (' + money(c.servicio) + ' que ya traía más ' + money(c.nuevoServicio) + ' del proyecto). Por cada $1 que debe pagar, genera $' + fmt(c.dscrPost) + '. ' +
          (sem.estado === 'verde'
            ? 'El flujo puede caer hasta ' + fmt(margen, 0) + '% antes de que la empresa deje de cubrir sus pagos.'
            : sem.estado === 'ambar'
            ? 'El colchón es delgado: basta una caída de ' + fmt(margen, 0) + '% en el flujo para quedar sin poder pagar. Un cliente grande que se atrase o un año flojo te deja en ceros.'
            : 'Faltan ' + money(falta) + ' al año. La empresa tendría que sacar ese dinero de la caja, de más deuda o de los socios, todos los años, solo para no caer en incumplimiento.'),
      quehacer:
        sem.estado === 'verde' || sinDato
          ? ''
          : 'Pide más plazo al banco: el mismo crédito repartido en más años baja el pago anual sin cambiar el monto. También puedes financiar más con caja, negociar un periodo de gracia, o reducir la inversión. En la vista de Crédito bancario puedes probar plazos y ver el DSCR de cada año.',
    };
  }

  return {
    titulo: 'Peso sobre FCF',
    subtitulo: 'Años de Free Cash Flow que cuesta la inversión',
    valor: ok(c.peso) ? fmt(c.peso) + ' años' : '—',
    formula: 'Peso de la inversión = Inversión propuesta ÷ Free Cash Flow anual',
    pasos: [
      ['Flujo de efectivo operativo', money(c.flujoOperativo)],
      ['− CAPEX necesario', money(c.capex)],
      ['= Free Cash Flow anual', money(c.fcf)],
      ['Inversión propuesta', money(c.inversion)],
      ['= Años de FCF que cuesta', ok(c.peso) ? fmt(c.peso) + ' años' : '—'],
    ],
    criterios: [
      { estado: 'verde', rango: 'Menos de 2 años', texto: 'La inversión es absorbible con el efectivo que ya genera el negocio.' },
      { estado: 'ambar', rango: 'De 2 a 3.5 años', texto: 'Inversión pesada: compromete el efectivo libre por varios años.' },
      { estado: 'rojo', rango: 'Más de 3.5 años', texto: 'Compromete demasiados años de generación: cualquier tropiezo se vuelve crítico.' },
    ],
    porque: sinDato
      ? 'No se puede calcular porque el negocio no genera efectivo libre: el Free Cash Flow es ' + money(c.fcf) + '. Antes de evaluar el tamaño de la inversión hay que resolver por qué la operación no deja efectivo después del CAPEX.'
      : 'La inversión de ' + money(c.inversion) + ' equivale a ' + fmt(c.peso) + ' años completos del efectivo libre que genera el negocio (' + money(c.fcf) + ' al año). Ese mismo efectivo es el que compite con el pago de deuda, los dividendos y la acumulación de caja. ' +
        (sem.estado === 'verde'
          ? 'Debajo de 2 años, el negocio la absorbe sin dejar de hacer todo lo demás.'
          : sem.estado === 'ambar'
          ? 'Entre 2 y 3.5 años, el proyecto se lleva buena parte de lo que el negocio genera: durante ese tiempo hay poco espacio para otra cosa.'
          : 'Arriba de 3.5 años, la empresa queda amarrada al proyecto: si no sale como se planeó, no hay generación para corregir el rumbo.'),
    quehacer:
      sem.estado === 'verde' || sinDato
        ? ''
        : 'Divide el proyecto en etapas para que cada una pese menos, revisa si el CAPEX necesario de la pestaña 04 puede posponerse, o busca un socio que entre con parte del monto en lugar de financiarlo todo la empresa.',
  };
}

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
const TIPOS_CREDITO = [
  { v: 'nuevo', n: 'Nuevo · financia la inversión', d: 'Todavía no está en el balance. Alimenta la pestaña 05: su pago anual es el servicio de la nueva deuda y con él se proyecta la empresa año por año.' },
  { v: 'vigente', n: 'Vigente · ya está en el balance', d: 'Es deuda que la empresa ya tiene. Alimenta la pestaña 02 con el saldo pendiente y la pestaña 03 con el capital y los intereses del año.' },
];
const SISTEMAS = [
  { v: 'insoluto', n: 'Saldos insolutos' },
  { v: 'fijo', n: 'Pago fijo (francés)' },
];
const FRECUENCIAS = [
  { v: '12', n: 'Mensual' },
  { v: '4', n: 'Trimestral' },
  { v: '1', n: 'Anual' },
];
const MAPA = [
  { id: 1, clave: 'Liquidez', pregunta: '¿Cuánto efectivo realmente puedo usar?', formula: 'Caja − Caja mínima', etiqueta: 'Caja disponible', plano: '¿Tengo dinero libre para invertir sin ahorcar la operación?' },
  { id: 2, clave: 'Apalancamiento', pregunta: '¿Qué tan endeudado estoy?', formula: 'Deuda neta / EBITDA', etiqueta: 'Apalancamiento', plano: '¿Ya estoy demasiado endeudado o todavía tengo espacio?' },
  { id: 3, clave: 'Operación', pregunta: '¿Qué tan cómodamente puedo pagar mis deudas?', formula: 'Flujo disponible / (Capital + intereses)', etiqueta: 'DSCR', plano: '¿Mi flujo alcanza para pagar la deuda que ya tengo —y eventualmente más?' },
  { id: 4, clave: 'Flujo', pregunta: '¿Cuánto efectivo libre genera realmente la empresa?', formula: 'Flujo operativo − CAPEX', etiqueta: 'FCF', plano: '¿Cuánto efectivo libre genera naturalmente el negocio?' },
  { id: 5, clave: 'Viabilidad', pregunta: '¿Cómo queda la empresa DESPUÉS de hacer la inversión?', formula: 'Recalcular caja + deuda + apalancamiento + DSCR', etiqueta: 'Post-inversión', plano: 'Si hago el proyecto y lo financio, ¿cómo queda financieramente la empresa?' },
];
const PESTANAS = [
  { id: 0, clave: 'Marco', quees: '', titulo: 'Cómo se decide', sigla: '', pregunta: 'No basta con que el proyecto pueda pagar la inversión. La empresa tiene que poder sobrevivir el camino hasta que la inversión empiece a pagar.' },
  { id: 1, clave: 'Liquidez', quees: 'Es el efectivo que la empresa puede comprometer hoy sin quedarse sin oxígeno: todo lo que hay en bancos, menos la reserva que la operación necesita para seguir pagando nómina, proveedores, renta e impuestos durante los meses que la dirección defina.', titulo: 'Caja disponible real', sigla: '', pregunta: '¿Cuánto puedo invertir sin tocar el oxígeno de la empresa?' },
  { id: 2, clave: 'Apalancamiento', quees: 'Toma la deuda financiera total, réstale la caja que realmente está disponible y compara el resultado contra el EBITDA anual.|Mientras menor sea el resultado, menor es el nivel de endeudamiento y mayor el margen para asumir nueva deuda.', titulo: 'Deuda neta ajustada / EBITDA', sigla: 'EBITDA = Earnings Before Interest, Taxes, Depreciation and Amortization · Utilidad antes de intereses, impuestos, depreciación y amortización', pregunta: '¿Qué tan endeudada está la empresa?' },
  { id: 3, clave: 'Cobertura', quees: 'Compara el efectivo que genera el negocio contra lo que tiene que pagar de deuda en el año, capital más intereses. Ya no pregunta cuánto debes, sino si el dinero alcanza para pagarlo.', titulo: 'DSCR', sigla: 'DSCR = Debt Service Coverage Ratio · Razón de cobertura del servicio de la deuda', pregunta: '¿El efectivo alcanza para pagar la deuda?' },
  { id: 4, clave: 'Generación', quees: 'Es el efectivo que queda realmente libre después de operar y de reponer lo que el negocio necesita para seguir funcionando. Utilidad, EBITDA y efectivo disponible no son lo mismo: esto último es lo único que puedes comprometer en una inversión.', titulo: 'Free Cash Flow', sigla: 'FCF = Free Cash Flow · Flujo de efectivo libre. CAPEX = Capital Expenditure · Inversión en activos', pregunta: '¿Cuánto efectivo libre genera de verdad el negocio?' },
  { id: 5, clave: 'Simulación', quees: 'Recalcula la empresa como si la inversión ya hubiera ocurrido: nueva caja, nueva deuda, nuevo apalancamiento y nueva cobertura. Aquí se ve si el proyecto cabe en el balance o lo rompe.', titulo: 'Posición post-inversión', sigla: '', pregunta: '¿Cómo queda la empresa el día después de invertir?' },
];
const CREDITO = { id: 6, clave: 'Financiamiento', quees: 'Convierte el monto que vas a financiar con deuda en una tabla de pagos real: cuánto se paga cada periodo, cuánto de eso es capital y cuánto interés, y cómo baja el saldo hasta llegar a cero.|El pago del primer año es exactamente el dato que la pestaña 05 necesita como servicio de la nueva deuda.', titulo: 'Crédito bancario', sigla: 'Saldos insolutos = capital constante y pago decreciente · Sistema francés = pago fijo. Tasa capturada como nominal anual; los montos van en pesos, igual que el resto de la herramienta.', pregunta: '¿Cómo se paga realmente el crédito que financia la inversión?' };
const VIGENTES = { id: 7, clave: 'Deuda actual', quees: 'Aquí vive toda la deuda que la empresa ya tiene contratada: un renglón por crédito, con su saldo, su tasa y los años que le faltan.|De aquí salen los dos números que ocupan las pestañas 02 y 03: la suma de saldos es la deuda financiera, y la suma de capital más intereses es el servicio anual.', titulo: 'Créditos vigentes', sigla: 'Capital del año = saldo ÷ años restantes · Intereses del año = saldo × tasa. Si un crédito tiene gracia o pagos irregulares, puedes capturar el servicio a mano al final.', pregunta: '¿Cuánta deuda trae la empresa hoy y cuánto le cuesta al año?' };
const TODAS = PESTANAS.concat([CREDITO, VIGENTES]);

export default function App() {
  const [d, setD] = useState<Datos>(SIMULACION);
  const [vigentes, setVigentes] = useState<Vigente[]>(VIGENTES_SIMULACION);
  const [tab, setTab] = useState<number>(0);
  const [detalle, setDetalle] = useState<boolean>(false);
  const [modal, setModal] = useState<string | null>(null);
  const c = calcular(d, vigentes);

  const setVig = (id: number, k: string) => (v: string) => setVigentes((prev) => prev.map((x) => (x.id === id ? { ...x, [k]: v } : x)));
  const quitarVig = (id: number) => setVigentes((prev) => prev.filter((x) => x.id !== id));
  const agregarVig = () =>
    setVigentes((prev) => prev.concat([{ ...VIGENTE_NUEVO, id: prev.reduce((a, x) => Math.max(a, x.id), 0) + 1 }]));
  const activa = TODAS.filter((p) => p.id === tab)[0] || PESTANAS[0];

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
      ? { estado: 'ambar', corto: 'Con condiciones', titulo: 'Procede con condiciones', texto: 'Ningún indicador queda en rojo, pero ' + ambares + ' queda(n) en zona de vigilancia. Define disparadores de alerta antes de firmar.' }
      : { estado: 'verde', corto: 'Procede', titulo: 'Procede', texto: 'La empresa absorbe la inversión y conserva liquidez, margen de endeudamiento y cobertura de deuda.' };

  const SEMS: { [k: string]: Semaforo } = { liquidez: s1p, apalancamiento: s2p, cobertura: s3p, peso: s4 };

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
              src="/profit120-logo.png"
              alt="Profit120"
            />
            <span className="hd-sep" />
            <div>
              <div className="hd-ey">Investment Readiness Score</div>
              <h1>Evaluación de inversión</h1>
            </div>
          </div>
          <div className="hd-rt">
            <button className={'btn lima' + (tab === 6 ? ' on' : '')} onClick={() => setTab(6)}>
              Crédito bancario
            </button>
            <button className={'btn lima' + (tab === 7 ? ' on' : '')} onClick={() => setTab(7)}>
              Créditos vigentes
            </button>
            <button className="btn" onClick={() => { setD(VACIO); setVigentes([]); }}>Restablecer</button>
            <button className="btn sim" onClick={() => { setD(SIMULACION); setVigentes(VIGENTES_SIMULACION); setTab(0); }}>
              Simulación
            </button>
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
          <>
          <label className="inv">
            <span className="inv-lb">Monto de la inversión a evaluar</span>
            <span className="inv-in">
              <span className="inv-pf">$</span>
              <input
                type="text"
                inputMode="decimal"
                value={agrupar(d.inversion)}
                onChange={(e) => set('inversion')(limpiar(e.target.value))}
                aria-label="Monto de la inversión a evaluar"
              />
            </span>
            <span className="inv-nt">Es el único lugar donde se captura el monto del proyecto. Las cinco preguntas de abajo miden a la empresa contra esta cifra: la 05 decide cómo se financia y la 04 mide cuántos años de flujo libre pesa.</span>
          </label>

          <section className="panel">
            <h2>Las cinco preguntas, en orden</h2>
            <div className="mapa">
              {MAPA.map((m) => (
                <button className="mapa-it" key={m.id} onClick={() => setTab(m.id)}>
                  <span className="mp-nm">{m.id}</span>
                  <span className="mp-tx">
                    <span className={'mp-cl' + (m.id === 5 ? ' res' : '')}>{m.clave}</span>
                    <b>{m.pregunta}</b>
                    <span>{m.formula}</span>
                    <span className="mp-pl">
                      <b>{m.etiqueta}</b> → {m.plano}
                    </span>
                  </span>
                  <span className="mp-ar">→</span>
                </button>
              ))}
            </div>
            <Nota>Las primeras cuatro miden la empresa de hoy. La quinta la vuelve a medir con la inversión ya hecha: es la única que responde si el negocio sobrevive el camino.</Nota>
          </section>
          </>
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
              <Campo
                etiqueta="EBITDA anual"
                nota="Utilidad de operación del año más depreciación y amortización: lo que genera el negocio antes de intereses, impuestos y partidas contables que no son salida de efectivo. Sale del estado de resultados y se captura a mano."
                valor={d.ebitda}
                onChange={set('ebitda')}
              />
              <Derivado
                etiqueta="Deuda financiera total"
                valor={money(c.deuda)}
                origen="Créditos vigentes"
                cuenta={
                  (c.ligaVigente ? money(c.saldoCredito) + ' del crédito de la tabla + ' : '') +
                  money(c.otrosCreditos) + ' de ' + fmt(c.filasVigentes.length, 0) + ' crédito(s) capturado(s)'
                }
                nota="Créditos bancarios, préstamos, bonos y arrendamientos financieros. No incluye cuentas por pagar de operación."
              />
              <div className="tg-bt vinculo">
                <button onClick={() => setTab(7)}>Ver o editar los créditos vigentes →</button>
              </div>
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
                lectura={
                  c.deudaNeta <= 0
                    ? 'La caja disponible (' + money(c.baseCaja) + ') supera a la deuda financiera (' + money(c.deuda) + '): la empresa no tiene deuda neta, tiene una posición de caja neta de ' + money(-c.deudaNeta) + '. El múltiplo sale negativo, que en la práctica significa apalancamiento cero y todo el margen disponible para endeudarse.'
                    : 'La deuda neta ajustada equivale a ' + fmt(c.apalancamiento) + ' años de EBITDA. Mientras más alto el múltiplo, menor capacidad para asumir deuda adicional.'
                }
              />
              <Nota>Criterio de clase: menos de 1.5x verde · 1.5x a 2.5x amarillo · más de 2.5x rojo. El límite real lo fija el banco y el sector.</Nota>
            </div>
          </section>
        )}

        {tab === 3 && (
          <section className="grid">
            <div className="panel">
              <h2>Datos</h2>
              <Derivado
                etiqueta="Servicio anual de deuda"
                valor={money(c.servicio)}
                origen="Créditos vigentes"
                cuenta={money(c.capital) + ' de capital + ' + money(c.intereses) + ' de intereses'}
                nota="Todo lo que hay que pagarle a los bancos en los próximos 12 meses. Sale de los saldos, tasas y plazos de la vista Créditos vigentes."
              />
              <div className="tg-bt vinculo">
                <button onClick={() => setTab(7)}>Ver o editar los créditos vigentes →</button>
              </div>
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
              <Campo etiqueta="Flujo de efectivo operativo" nota="Efectivo que deja el negocio después de cobrar a clientes y pagar proveedores, nómina, renta, impuestos y demás gastos de operación. Ej.: entran $20,000,000 y salen $10,000,000 → flujo operativo = $10,000,000." valor={d.flujoOperativo} onChange={set('flujoOperativo')} />
              <Campo etiqueta="CAPEX necesario" nota="Inversión para mantener funcionando el negocio actual. Ej.: reemplazar una máquina que ya se dañó." valor={d.capex} onChange={set('capex')} />
              <Derivado
                etiqueta="Inversión propuesta"
                valor={money(c.inversion)}
                origen="Pestaña 00"
                cuenta={money(c.montoCaja) + ' con caja + ' + money(c.montoDeuda) + ' con deuda'}
                nota="El monto del proyecto se captura en la portada y la mezcla de financiamiento se decide en la pestaña 05. Aquí solo se usa para medir cuántos años de Free Cash Flow pesa."
              />
              <div className="tg-bt vinculo">
                <button onClick={() => setTab(0)}>Cambiar el monto en la pestaña 00 →</button>
              </div>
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
              <Derivado
                etiqueta="Inversión propuesta"
                valor={money(c.inversion)}
                origen="Pestaña 00"
                cuenta={money(c.montoCaja) + ' con caja + ' + money(c.montoDeuda) + ' con deuda'}
                nota="El monto se captura una sola vez, en la portada. Aquí se decide cómo se financia."
              />
              <div className="tg-bt vinculo">
                <button onClick={() => setTab(0)}>Cambiar el monto en la pestaña 00 →</button>
              </div>
              <label className="campo">
                <span className="campo-lb">Porcentaje financiado con caja</span>
                <div className="sl-bx">
                  <input className="slider" type="range" min="0" max="100" step="5" value={d.pctCaja} onChange={(e) => set('pctCaja')(e.target.value)} />
                  {ok(c.pctEquilibrio) ? (
                    <div className="sl-eq">
                      <span className="sl-zn" style={{ width: 'calc(8px + (100% - 16px) * ' + c.pctEquilibrio / 100 + ')' }} />
                      <span className="sl-mk" style={{ left: 'calc(8px + (100% - 16px) * ' + c.pctEquilibrio / 100 + ')' }}>
                        <i />
                        <b>{fmt(c.pctEquilibrio, 0)}%</b>
                      </span>
                    </div>
                  ) : null}
                </div>
                {ok(c.pctEquilibrio) ? (
                  <span className="sl-nt">
                    {c.equilibrioFuera ? (
                      <span>La caja disponible ({money(c.cajaDisponible)}) alcanza para financiar la inversión completa: toda la barra queda en verde.</span>
                    ) : c.pctEquilibrio <= 0 ? (
                      <span>No hay caja libre: cualquier porcentaje con recursos propios sale de la reserva operativa. El punto de equilibrio está en 0%.</span>
                    ) : (
                      <>
                        <span>
                          <b>Punto de equilibrio: {fmt(c.pctEquilibrio, 0)}%</b> — es lo máximo que puedes poner de caja ({money(c.cajaDisponible)}) sin tocar la reserva operativa. A la derecha del triángulo, la inversión empieza a comerse el oxígeno del negocio.
                        </span>
                        {c.pctCaja > c.pctSeguro ? (
                          <button type="button" className="sl-bt" onClick={() => set('pctCaja')(String(c.pctSeguro))}>
                            Llevar al máximo en verde ({fmt(c.pctSeguro, 0)}%)
                          </button>
                        ) : null}
                      </>
                    )}
                  </span>
                ) : null}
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
                <button type="button" className="mg-bl" onClick={() => setModal('apalancamiento')} aria-label="Ver qué es el apalancamiento, cómo se mide y para qué sirve">
                  <span className="mg-lb">Apalancamiento</span>
                  <span className="mg-vl" style={{ color: color(s2.estado) }}>{mult(c.apalancamiento)}</span>
                  <span className="mg-ar">→</span>
                  <span className="mg-vl" style={{ color: color(s2p.estado) }}>{mult(c.apalancamientoPost)}</span>
                  <span className="mg-q">?</span>
                </button>
                <button type="button" className="mg-bl" onClick={() => setModal('cobertura')} aria-label="Ver qué es el DSCR, cómo se mide y para qué sirve">
                  <span className="mg-lb">DSCR</span>
                  <span className="mg-vl" style={{ color: color(s3.estado) }}>{mult(c.dscr)}</span>
                  <span className="mg-ar">→</span>
                  <span className="mg-vl" style={{ color: color(s3p.estado) }}>{mult(c.dscrPost)}</span>
                  <span className="mg-q">?</span>
                </button>
              </div>
              <span className="mg-ay">Pica cualquiera de los dos para ver qué mide, cómo se calcula y por qué importa.</span>

              {c.ligaNueva && c.proyeccion.length > 0 ? (
                <div className="proy">
                  <h3>Proyección año por año del crédito</h3>
                  <p className="proy-og">
                    Sale del crédito de la <b>pestaña 06</b>{c.credMontoAuto ? ', cuyo monto sigue la mezcla caja/deuda de arriba' : ', capturado a mano'}: {money(c.credMonto)} a {fmt(c.credTasa * 100, 2)}% anual, {fmt(c.credPlazo, 0)} años, sistema {c.credSistema === 'fijo' ? 'de pago fijo' : 'de saldos insolutos'}. El renglón resaltado —año {fmt(c.credAnio, 0)}— es el que las pestañas 02, 03 y 05 están usando para calcular el resultado final.
                  </p>
                  <div className="tg-bt vinculo">
                    <button onClick={() => setTab(6)}>Ver o editar el crédito en la pestaña 06 →</button>
                  </div>
                  {Math.abs(c.credMonto - c.montoDeuda) > 0.005 ? (
                    <div className="alerta" style={{ marginBottom: 12 }}>
                      El crédito de la tabla es de {money(c.credMonto)} y la mezcla de arriba financia {money(c.montoDeuda)} con deuda. Empata las dos cifras o la proyección no corresponde a esta inversión.
                    </div>
                  ) : null}
                  <div className="tabla-sc">
                    <table className="tabla compacta">
                      <thead>
                        <tr><th>Año</th><th>Saldo del crédito</th><th>Capital</th><th>Intereses</th><th>Servicio total</th><th>Deuda neta / EBITDA</th><th>DSCR</th></tr>
                      </thead>
                      <tbody>
                        {c.proyeccion.map((p) => {
                          const sa = semApalancamiento(p.apalancamiento);
                          const sd = semDscr(p.dscr);
                          return (
                            <tr key={p.anio} className={p.anio === c.credAnio ? 'sel' : ''}>
                              <td>
                                {p.anio}
                                {p.anio === c.credAnio ? <em className="proy-en">en uso</em> : null}
                              </td>
                              <td className="mono">{money(p.saldo)}</td>
                              <td className="mono">{money(p.capital)}</td>
                              <td className="mono">{money(p.interes)}</td>
                              <td className="mono fuerte">{money(p.servicio)}</td>
                              <td className="mono" style={{ color: color(sa.estado) }}>{mult(p.apalancamiento)}</td>
                              <td className="mono fuerte" style={{ color: color(sd.estado) }}>{mult(p.dscr)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <Nota>Cada renglón recalcula la empresa con la inversión ya hecha y el crédito en el punto que le toca: la deuda baja conforme amortizas, así que el apalancamiento y el DSCR mejoran solos con el tiempo. El renglón resaltado es el año que están usando las pestañas. Supone EBITDA y flujo disponible constantes.</Nota>
                </div>
              ) : null}

              <div className="veredicto" style={{ background: fondo(veredicto.estado), borderColor: color(veredicto.estado) }}>
                <div className="vr-tt" style={{ color: color(veredicto.estado) }}>{veredicto.titulo}</div>
                <p>{veredicto.texto}</p>
                <div className="vr-ch">
                  <Chip nombre="Liquidez" sem={s1p} onClick={() => setModal('liquidez')} />
                  <Chip nombre="Apalancamiento" sem={s2p} onClick={() => setModal('apalancamiento')} />
                  <Chip nombre="Cobertura" sem={s3p} onClick={() => setModal('cobertura')} />
                  <Chip nombre="Peso sobre FCF" sem={s4} onClick={() => setModal('peso')} />
                </div>
                <span className="vr-ay">Pica cualquiera para ver por qué quedó en ese color.</span>
              </div>
            </div>
          </section>
        )}

        {tab === 6 && (
          <section className="grid">
            <div className="panel">
              <h2>Condiciones del crédito</h2>
              <label className="campo">
                <span className="campo-lb">¿Qué crédito es este?</span>
                <div className="tg-bt col">
                  {TIPOS_CREDITO.map((x) => (
                    <button key={x.v} className={c.credTipo === x.v ? 'on' : ''} onClick={() => set('credTipo')(x.v)}>{x.n}</button>
                  ))}
                </div>
                <span className="campo-nt">{(TIPOS_CREDITO.filter((x) => x.v === c.credTipo)[0] || TIPOS_CREDITO[0]).d}</span>
              </label>
              <label className="campo">
                <span className="campo-lb">Sistema de amortización</span>
                <div className="tg-bt">
                  {SISTEMAS.map((x) => (
                    <button key={x.v} className={c.credSistema === x.v ? 'on' : ''} onClick={() => set('credSistema')(x.v)}>{x.n}</button>
                  ))}
                </div>
                <span className="campo-nt">
                  {c.credSistema === 'insoluto'
                    ? 'Saldos insolutos: se amortiza siempre el mismo capital y el interés se calcula sobre el saldo, así que el pago va bajando cada periodo.'
                    : 'Sistema francés: el pago es igual todos los periodos; al principio casi todo es interés y al final casi todo es capital.'}
                </span>
              </label>
              {c.credMontoAuto ? (
                <>
                  <Derivado
                    etiqueta="Monto del crédito"
                    valor={money(c.credMonto)}
                    origen="Pestaña 05"
                    cuenta={fmt(100 - c.pctCaja, 0) + '% de ' + money(c.inversion) + ' financiado con deuda'}
                    nota="Se mueve solo conforme cambias la proporción caja/deuda de la pestaña 05, así que la tabla de amortización siempre corresponde a esta inversión."
                  />
                  <div className="tg-bt" style={{ marginBottom: 16 }}>
                    <button onClick={() => setD((prev) => ({ ...prev, credMontoAuto: 'no' }))}>
                      Ajustar al crédito bancario ({money(c.credMontoCapturado)})
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <Campo etiqueta="Monto del crédito" nota="Monto que realmente te está ofreciendo el banco. Si no empata con la parte financiada con deuda de la pestaña 05, la proyección te avisa la diferencia." valor={d.credMonto} onChange={set('credMonto')} />
                  <div className="tg-bt" style={{ marginBottom: 16 }}>
                    {c.credTipo === 'nuevo' ? (
                      <button onClick={() => setD((prev) => ({ ...prev, credMontoAuto: 'si' }))}>
                        Volver a seguir la mezcla de la pestaña 05 ({money(c.montoDeuda)})
                      </button>
                    ) : (
                      <button onClick={() => set('credMonto')(String(Math.round(c.montoDeuda * 100) / 100))}>
                        Usar el monto financiado con deuda ({money(c.montoDeuda)})
                      </button>
                    )}
                  </div>
                </>
              )}
              <Campo etiqueta="Tasa anual" nota="Tasa nominal anual que ofrece el banco, antes de comisiones. Se divide entre el número de pagos al año." valor={d.credTasa} onChange={set('credTasa')} moneda={false} unidad="% anual" />
              <Campo etiqueta="Plazo" nota="Años totales del crédito, incluyendo el periodo de gracia si lo hay." valor={d.credPlazo} onChange={set('credPlazo')} moneda={false} unidad="años" />
              <label className="campo">
                <span className="campo-lb">Frecuencia de pago</span>
                <div className="tg-bt">
                  {FRECUENCIAS.map((f) => (
                    <button key={f.v} className={d.credFrec === f.v ? 'on' : ''} onClick={() => set('credFrec')(f.v)}>{f.n}</button>
                  ))}
                </div>
                <span className="campo-nt">Número de pagos al año. La tabla se arma con esa periodicidad y se resume por año.</span>
              </label>
              <Campo etiqueta="Periodo de gracia" nota="Pagos iniciales en los que solo se cubren intereses y el saldo no baja. Captura 0 si el crédito amortiza desde el primer pago." valor={d.credGracia} onChange={set('credGracia')} moneda={false} unidad="pagos" />
              <Nota>La gracia baja el pago de los primeros años, pero encarece el crédito: el saldo sigue completo generando intereses.</Nota>

              <div className="liga-bx">
                <div className="lg-hd">
                  <span className="lg-tt">Ligar esta tabla a las pestañas</span>
                  <div className="tg-bt">
                    <button className={d.credLiga === 'si' ? 'on' : ''} onClick={() => set('credLiga')('si')}>Sí</button>
                    <button className={d.credLiga !== 'si' ? 'on' : ''} onClick={() => set('credLiga')('no')}>No</button>
                  </div>
                </div>
                <Campo etiqueta="Año de la tabla que se usa" nota="Las pestañas ligadas leen ese renglón del resumen anual. Cambia el año para ver cómo se mueven apalancamiento y DSCR conforme el crédito se paga." valor={d.credAnio} onChange={set('credAnio')} moneda={false} unidad={c.hayTabla ? 'de ' + fmt(c.amortAnios.length, 0) : 'año'} />
                {c.liga ? (
                  <div className="dg">
                    {c.credTipo === 'vigente' ? (
                      <>
                        <div className="dg-rw liga"><span>Saldo pendiente → deuda financiera <em>pestaña 02</em></span><b>{money(c.saldoCredito)}</b></div>
                        <div className="dg-rw liga"><span>Capital del año → servicio de deuda <em>pestaña 03</em></span><b>{money(c.capitalCredito)}</b></div>
                        <div className="dg-rw liga"><span>Intereses del año → servicio de deuda <em>pestaña 03</em></span><b>{money(c.interesCredito)}</b></div>
                      </>
                    ) : (
                      <>
                        <div className="dg-rw liga"><span>Servicio del año → nueva deuda <em>pestaña 05</em></span><b>{money(c.servicioCreditoAnio)}</b></div>
                        <div className="dg-rw liga"><span>Saldo pendiente del año <em>proyección 05</em></span><b>{money(c.saldoCredito)}</b></div>
                      </>
                    )}
                    <div className="dg-tt"><span>Año {fmt(c.credAnio, 0)} de la tabla</span><b>{money(c.servicioCreditoAnio)}</b></div>
                  </div>
                ) : (
                  <span className="enlace">Sin ligar, las pestañas usan solo las cifras que capturaste a mano y esta tabla queda como cálculo aparte.</span>
                )}
              </div>
            </div>

            <div className="panel">
              <h2>Tabla de amortización {c.credSistema === 'insoluto' ? 'a saldos insolutos' : '— sistema francés'}</h2>
              <div className="kpis">
                <div className="kp">
                  <span className="kp-lb">{c.credSistema === 'fijo' ? 'Pago por periodo' : 'Primer pago'}</span>
                  <span className="kp-vl">{money(c.credSistema === 'fijo' ? c.pagoFijo : c.primerPago)}</span>
                  <span className="kp-nt">
                    {c.credSistema === 'fijo'
                      ? (c.credGracia > 0 ? 'Fijo después de ' + fmt(c.credGracia, 0) + ' pago(s) de solo interés.' : 'Igual todos los periodos.')
                      : 'Decreciente hasta ' + money(c.ultimoPago) + '. Capital fijo de ' + money(c.capitalPeriodo) + ' por pago.'}
                  </span>
                </div>
                <div className="kp">
                  <span className="kp-lb">Servicio del año 1</span>
                  <span className="kp-vl">{money(c.servicioCredito)}</span>
                  <span className="kp-nt">Capital + intereses de los primeros 12 meses.</span>
                </div>
                <div className="kp">
                  <span className="kp-lb">Intereses totales</span>
                  <span className="kp-vl" style={{ color: T.rojo }}>{money(c.interesTotal)}</span>
                  <span className="kp-nt">{c.credMonto > 0 ? fmt((c.interesTotal / c.credMonto) * 100, 1) + '% del monto prestado.' : '—'}</span>
                </div>
                <div className="kp">
                  <span className="kp-lb">Costo total</span>
                  <span className="kp-vl">{money(c.pagoTotal)}</span>
                  <span className="kp-nt">Todo lo que sale de caja durante el plazo.</span>
                </div>
              </div>

              {c.amortAnios.length === 0 ? (
                <div className="alerta">Captura monto y plazo mayores a cero para generar la tabla.</div>
              ) : (
                <>
                  <div className="tabla-sc auto">
                  <table className="tabla compacta">
                    <thead>
                      <tr><th>Año</th><th>Saldo inicial</th><th>Capital</th><th>Intereses</th><th>Pago del año</th><th>Saldo pendiente</th></tr>
                    </thead>
                    <tbody>
                      {c.amortAnios.map((a) => (
                        <tr key={a.anio} className={a.gracia ? 'gracia' : ''}>
                          <td>{a.anio}{a.gracia ? ' · gracia' : ''}</td>
                          <td className="mono">{money(a.saldoIni)}</td>
                          <td className="mono">{money(a.capital)}</td>
                          <td className="mono">{money(a.interes)}</td>
                          <td className="mono fuerte">{money(a.pago)}</td>
                          <td className="mono">{money(a.saldoFin)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td>Total</td>
                        <td className="mono">—</td>
                        <td className="mono">{money(c.credMonto)}</td>
                        <td className="mono">{money(c.interesTotal)}</td>
                        <td className="mono fuerte">{money(c.pagoTotal)}</td>
                        <td className="mono">{money(0)}</td>
                      </tr>
                    </tfoot>
                  </table>
                  </div>

                  <div className="tg-bt" style={{ marginTop: 14 }}>
                    <button className={detalle ? 'on' : ''} onClick={() => setDetalle(!detalle)}>
                      {detalle ? 'Ocultar detalle por periodo' : 'Ver detalle por periodo (' + fmt(c.nTotal, 0) + ' pagos)'}
                    </button>
                  </div>

                  {detalle ? (
                    <div className="tabla-sc">
                      <table className="tabla compacta">
                        <thead>
                          <tr><th>Año</th><th>Periodo</th><th>Interés</th><th>Capital</th><th>Pago</th><th>Saldo pendiente</th></tr>
                        </thead>
                        <tbody>
                          {c.amortPeriodos.map((p) => (
                            <tr key={p.n} className={p.gracia ? 'gracia' : ''}>
                              <td>{p.anio}</td>
                              <td className="mono">{p.n}{p.gracia ? ' · gracia' : ''}</td>
                              <td className="mono">{money(p.interes)}</td>
                              <td className="mono">{money(p.capital)}</td>
                              <td className="mono fuerte">{money(p.pago)}</td>
                              <td className="mono">{money(p.saldoFin)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}

                  <Resultado
                    titulo="DSCR con este crédito"
                    valor={mult(c.dscrCredito)}
                    sem={semDscr(c.dscrCredito)}
                    lectura={'Sumando el servicio del año 1 de este crédito (' + money(c.servicioCredito) + ') al servicio que ya paga la empresa (' + money(c.servicio) + '), el flujo disponible cubre ' + fmt(c.dscrCredito) + ' veces la deuda total.'}
                  />

                  <div className="sync">
                    {c.ligaNueva ? (
                      <span>
                        La pestaña 05 está tomando el servicio del año {fmt(c.credAnio, 0)} de esta tabla: <b>{money(c.servicioCreditoAnio)}</b>. Se actualiza sola al cambiar las condiciones del crédito.
                      </span>
                    ) : c.ligaVigente ? (
                      <span>
                        Este crédito está ligado como deuda vigente: suma <b>{money(c.saldoCredito)}</b> a la deuda financiera de la pestaña 02 y <b>{money(c.servicioCreditoAnio)}</b> al servicio de la pestaña 03.
                      </span>
                    ) : (
                      <>
                        <span>
                          La pestaña 05 está simulando con un servicio de nueva deuda de <b>{money(c.nuevoServicio)}</b>.
                          {Math.abs(c.nuevoServicio - c.servicioCreditoAnio) > 0.005
                            ? ' Esta tabla arroja ' + money(c.servicioCreditoAnio) + ' en el año ' + fmt(c.credAnio, 0) + '.'
                            : ' Coincide con esta tabla.'}
                        </span>
                        <button onClick={() => set('nuevoServicio')(String(Math.round(c.servicioCreditoAnio * 100) / 100))}>
                          Llevar a la simulación
                        </button>
                      </>
                    )}
                  </div>

                  <Nota>El año más caro del crédito es {money(c.servicioMaximo)}{c.credSistema === 'insoluto' ? ' y siempre es el primero, porque el pago va bajando' : ''}. Si hay periodo de gracia, el DSCR de los primeros años se ve mejor de lo que realmente será: revisa la cobertura contra el año más caro, no contra el primero.</Nota>
                </>
              )}
            </div>
          </section>
        )}

        {tab === 7 && (
          <section className="grid">
            <div className="panel">
              <h2>Créditos que la empresa ya tiene</h2>
              {c.filasVigentes.length === 0 ? (
                <div className="cv-vacio">
                  Todavía no hay créditos capturados. Si la empresa no debe nada a bancos, déjalo así: la deuda financiera y el servicio anual quedan en cero.
                </div>
              ) : (
                <div className="cv-lista">
                  {c.filasVigentes.map((v) => (
                    <div className="cv-it" key={v.id}>
                      <div className="cv-hd">
                        <input
                          className="cv-nm"
                          type="text"
                          value={v.nombre}
                          placeholder="Nombre del crédito"
                          onChange={(e) => setVig(v.id, 'nombre')(e.target.value)}
                          aria-label="Nombre del crédito"
                        />
                        <button type="button" className="cv-x" onClick={() => quitarVig(v.id)} aria-label="Quitar crédito">×</button>
                      </div>
                      <div className="cv-gr">
                        <label className="cv-cp">
                          <span>Saldo</span>
                          <span className="campo-in con-signo">
                            <span className="campo-pf">$</span>
                            <input type="text" inputMode="decimal" value={agrupar(String(v.saldo))} onChange={(e) => setVig(v.id, 'saldo')(limpiar(e.target.value))} aria-label="Saldo" />
                          </span>
                        </label>
                        <label className="cv-cp">
                          <span>Tasa</span>
                          <span className="campo-in">
                            <input type="text" inputMode="decimal" value={v.tasa} onChange={(e) => setVig(v.id, 'tasa')(e.target.value)} aria-label="Tasa anual" />
                            <span className="campo-un">%</span>
                          </span>
                        </label>
                        <label className="cv-cp">
                          <span>Plazo</span>
                          <span className="campo-in">
                            <input type="text" inputMode="decimal" value={v.plazo} onChange={(e) => setVig(v.id, 'plazo')(e.target.value)} aria-label="Años restantes" />
                            <span className="campo-un">años</span>
                          </span>
                        </label>
                      </div>
                      <div className="cv-ft">
                        <span>Capital {money(v.capital)} · Intereses {money(v.interes)}</span>
                        <b>{money(v.servicio)} al año</b>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="tg-bt">
                <button onClick={agregarVig}>+ Agregar crédito</button>
              </div>
              <Nota>Cada renglón calcula su propio pago anual: el capital es el saldo entre los años que faltan, y los intereses son el saldo por la tasa. Los créditos que ya liquidaste, quítalos.</Nota>
            </div>

            <div className="panel">
              <h2>Lo que alimenta a las pestañas</h2>
              <div className="dg">
                {c.ligaVigente ? (
                  <div className="dg-rw liga">
                    <span>Crédito bancario de la tabla <em>año {fmt(c.credAnio, 0)}</em></span>
                    <b>{money(c.saldoCredito)}</b>
                  </div>
                ) : null}
                <div className="dg-rw">
                  <span>Créditos capturados aquí <em>{fmt(c.filasVigentes.length, 0)} renglón(es)</em></span>
                  <b>{money(c.otrosCreditos)}</b>
                </div>
                <div className="dg-tt"><span>= Deuda financiera · pestaña 02</span><b>{money(c.deuda)}</b></div>
              </div>

              <div className="dg" style={{ marginTop: 14 }}>
                {c.ligaVigente ? (
                  <div className="dg-rw liga">
                    <span>Servicio del crédito de la tabla <em>año {fmt(c.credAnio, 0)}</em></span>
                    <b>{money(c.capitalCredito + c.interesCredito)}</b>
                  </div>
                ) : null}
                <div className="dg-rw"><span>Capital de los créditos de aquí</span><b>{money(c.capitalCapturado)}</b></div>
                <div className="dg-rw"><span>Intereses de los créditos de aquí</span><b>{money(c.interesesCapturados)}</b></div>
                <div className="dg-tt"><span>= Servicio anual · pestaña 03</span><b>{money(c.servicio)}</b></div>
              </div>

              {c.otrosAuto ? (
                <div className="tg-bt" style={{ marginTop: 14 }}>
                  <button onClick={() => setD((prev) => ({ ...prev, otrosAuto: 'no', capital: String(Math.round(c.otrosCapitalCalc * 100) / 100), intereses: String(Math.round(c.otrosInteresCalc * 100) / 100) }))}>
                    El servicio real no cuadra: capturarlo a mano
                  </button>
                </div>
              ) : (
                <div className="cv-manual">
                  <span className="campo-lb">Servicio capturado a mano</span>
                  <span className="campo-nt">Úsalo cuando algún crédito tenga periodo de gracia, pagos irregulares o tasas mixtas y la fórmula de arriba no lo refleje.</span>
                  <div className="dos">
                    <Campo etiqueta="Capital del año" valor={d.capital} onChange={set('capital')} />
                    <Campo etiqueta="Intereses del año" valor={d.intereses} onChange={set('intereses')} />
                  </div>
                  <div className="tg-bt">
                    <button onClick={() => set('otrosAuto')('si')}>Volver a calcularlo desde los saldos ({money(c.otrosServicioCalc)})</button>
                  </div>
                </div>
              )}

              <Resultado
                titulo="Deuda neta ajustada / EBITDA"
                valor={mult(c.apalancamiento)}
                sem={s2}
                lectura={'Con esta deuda y la caja disponible de ' + money(c.baseCaja) + ', la empresa queda en ' + mult(c.apalancamiento) + ' de EBITDA. Es el mismo número de la pestaña 02.'}
              />
              <Resultado
                titulo="DSCR"
                valor={mult(c.dscr)}
                sem={s3}
                lectura={'Con este servicio anual de ' + money(c.servicio) + ' y un flujo disponible de ' + money(c.flujoServicio) + ', la cobertura queda en ' + mult(c.dscr) + '. Es el mismo número de la pestaña 03.'}
              />
              {c.hayTabla && c.credTipo === 'nuevo' ? (
                <span className="enlace enlace-bt">
                  El crédito de la tabla de amortización está marcado como nuevo, así que no cuenta como deuda de hoy. Si ya lo tienes contratado, márcalo como vigente y su saldo entra solo aquí arriba.
                  <span className="tg-bt">
                    <button onClick={() => setD((prev) => ({ ...prev, credTipo: 'vigente', credLiga: 'si' }))}>Marcarlo como crédito vigente</button>
                  </span>
                </span>
              ) : null}
            </div>
          </section>
        )}
      </main>

      {modal ? (
        <ModalIndicador
          datos={explicar(modal, c, SEMS[modal])}
          sem={SEMS[modal]}
          onClose={() => setModal(null)}
        />
      ) : null}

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

function Chip(p: { nombre: string; sem: Semaforo; onClick?: () => void }) {
  if (!p.onClick) {
    return (
      <span className="chip" style={{ borderColor: color(p.sem.estado), color: color(p.sem.estado) }}>
        <i style={{ background: color(p.sem.estado) }} />
        {p.nombre}
      </span>
    );
  }
  return (
    <button
      type="button"
      className="chip chip-bt"
      style={{ borderColor: color(p.sem.estado), color: color(p.sem.estado) }}
      onClick={p.onClick}
      aria-label={'Por qué ' + p.nombre + ' quedó en ' + p.sem.etiqueta}
    >
      <i style={{ background: color(p.sem.estado) }} />
      {p.nombre}
      <em style={{ borderColor: color(p.sem.estado) }}>?</em>
    </button>
  );
}

function ModalIndicador(p: { datos: ReturnType<typeof explicar>; sem: Semaforo; onClose: () => void }) {
  const e = p.datos;
  const col = color(p.sem.estado);
  return (
    <div className="modal-bg" onClick={p.onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={e.titulo} onClick={(ev) => ev.stopPropagation()}>
        <button type="button" className="md-x" onClick={p.onClose} aria-label="Cerrar">×</button>
        <div className="md-hd" style={{ background: fondo(p.sem.estado), borderColor: col }}>
          <span className="md-kb">{e.titulo}</span>
          <span className="md-st">{e.subtitulo}</span>
          <span className="md-vl" style={{ color: col }}>{e.valor}</span>
          <span className="md-sm" style={{ color: col }}>
            <i style={{ background: col }} />
            {p.sem.etiqueta}
          </span>
        </div>
        <div className="md-bd">
          <p className="md-pq">{e.porque}</p>
          <Formula texto={e.formula} pasos={e.pasos} />
          <div className="md-cr">
            <span className="md-cr-tt">Criterio</span>
            {e.criterios.map((k: { estado: string; rango: string; texto: string }, i: number) => (
              <div className={'md-cr-rw' + (k.estado === p.sem.estado ? ' on' : '')} key={i}>
                <i style={{ background: color(k.estado) }} />
                <b>{k.rango}</b>
                <span>{k.texto}</span>
              </div>
            ))}
          </div>
          {e.quehacer ? (
            <div className="md-qh">
              <span className="md-qh-tt">Qué mover para cambiarlo</span>
              <p>{e.quehacer}</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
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
      <td className="mono" style={{ color: col }}>{flecha} {ok(p.delta) ? fmt(Math.abs(p.delta), Math.abs(p.delta) >= 1000 ? 0 : 2) : '—'}</td>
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
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@500;700&display=swap');
.app *, .app *::before, .app *::after { box-sizing: border-box; }
.app { background:${T.papel}; color:${T.tinta}; font-family:Inter,system-ui,-apple-system,sans-serif; min-height:100vh; -webkit-font-smoothing:antialiased; }
.app h1,.app h2 { font-family:'Space Grotesk',Inter,sans-serif; margin:0; letter-spacing:-0.02em; }
.mono,.app input,.res-vl,.ci-vl,.mg-vl,.fo-rw b { font-family:'JetBrains Mono',ui-monospace,monospace; font-variant-numeric:tabular-nums; }

.hd { background:${T.tinta}; color:${T.papel}; padding:20px 28px; }
.hd-in { max-width:1180px; margin:0 auto; display:flex; align-items:flex-end; justify-content:space-between; gap:24px; flex-wrap:wrap; }
.hd-lf { display:flex; align-items:center; gap:20px; }
.hd-logo { height:44px; width:auto; display:block; mix-blend-mode:screen; }
.hd-sep { width:1px; align-self:stretch; background:rgba(255,255,255,.16); }
.hd-ey { font-size:11px; letter-spacing:.18em; text-transform:uppercase; color:${T.lima}; font-weight:600; }
.hd h1 { font-size:30px; margin-top:6px; }
.hd-rt { display:flex; align-items:center; gap:14px; }
.btn { background:transparent; border:1px solid #3A3A38; color:${T.papel}; padding:8px 14px; border-radius:2px; font:inherit; font-size:12px; cursor:pointer; }
.btn:hover { border-color:${T.lima}; color:${T.lima}; }
.btn.lima { background:${T.lima}; border-color:${T.lima}; color:${T.tinta}; font-weight:600; }
.btn.lima:hover { background:transparent; border-color:${T.lima}; color:${T.lima}; }
.btn.lima.on { background:transparent; border-color:${T.lima}; color:${T.lima}; box-shadow:inset 0 0 0 1px ${T.lima}; }
.btn.sim { border-color:${T.papel}; color:${T.papel}; }
.btn.sim:hover { background:${T.papel}; color:${T.tinta}; border-color:${T.papel}; }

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
.inv { display:block; background:${T.blanco}; border:1px solid ${T.linea}; border-left:4px solid ${T.azul}; border-radius:3px; padding:22px 24px; margin-bottom:16px; }
.inv-lb { display:block; font-family:'Space Grotesk',Inter,sans-serif; font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:.14em; color:${T.tinta}; margin-bottom:12px; }
.inv-in { display:flex; align-items:center; gap:4px; border:1px solid ${T.linea}; border-radius:2px; padding:6px 16px; background:${T.blanco}; }
.inv-in:focus-within { border-color:${T.azul}; box-shadow:0 0 0 3px rgba(29,78,216,.14); }
.inv-pf { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:32px; font-weight:700; color:${T.azul}; }
.inv-in input { flex:1; min-width:0; border:0; outline:none; background:transparent; padding:4px 0; font-family:'JetBrains Mono',ui-monospace,monospace; font-variant-numeric:tabular-nums; font-size:38px; font-weight:700; letter-spacing:-.01em; color:${T.azul}; }
.inv-nt { display:block; font-size:12.5px; line-height:1.55; color:${T.gris}; margin-top:12px; max-width:78ch; }
@media (max-width:640px) { .inv { padding:18px; } .inv-pf { font-size:24px; } .inv-in input { font-size:27px; } }
.mapa { display:grid; gap:9px; }
.mapa-it { display:flex; align-items:flex-start; gap:14px; text-align:left; background:${T.blanco}; border:1px solid ${T.linea}; border-radius:2px; padding:13px 16px; cursor:pointer; font:inherit; }
.mapa-it:hover { border-color:${T.tinta}; }
.mapa-it:hover .mp-ar { color:${T.tinta}; }
.mp-nm { width:30px; height:30px; flex:none; margin-top:1px; display:flex; align-items:center; justify-content:center; background:${T.tinta}; color:${T.lima}; font-family:'JetBrains Mono',ui-monospace,monospace; font-size:13px; font-weight:700; border-radius:2px; }
.mp-tx { display:flex; flex-direction:column; gap:3px; }
.mp-tx b { font-size:14.5px; font-weight:600; line-height:1.35; }
.mp-tx .mp-cl { font-family:'Inter',system-ui,sans-serif; font-size:19px; font-weight:900; letter-spacing:0.01em; text-transform:uppercase; color:${T.limaTexto}; line-height:1.1; margin-bottom:3px; -webkit-text-stroke:0.4px ${T.limaTexto}; }
.mp-tx .mp-cl.res { color:${T.verde}; -webkit-text-stroke-color:${T.verde}; }
.mp-tx span { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:11.5px; color:${T.gris}; }
.mp-pl { font-family:'Inter',system-ui,sans-serif !important; font-size:12.5px !important; color:${T.gris}; line-height:1.45; margin-top:3px; }
.mp-pl b { font-size:12.5px; font-weight:600; color:${T.tinta}; }
.mp-ar { margin-left:auto; align-self:center; color:#B3B2AB; font-size:16px; }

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
.campo-pf { display:flex; align-items:center; padding:0 2px 0 12px; font-family:'JetBrains Mono',ui-monospace,monospace; font-size:16px; font-weight:700; color:${T.azul}; background:${T.blanco}; }
/* Azul = cifra capturada a mano. Negro = cifra que sale de una fórmula. */
.campo-in input { flex:1; border:0; padding:10px 12px; font-size:16px; font-weight:700; background:${T.blanco}; color:${T.azul}; min-width:0; }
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

.slider { width:100%; accent-color:${T.azul}; margin:4px 0; position:relative; z-index:2; }
.sl-bx { position:relative; padding-bottom:20px; }
.sl-eq { position:absolute; left:0; right:0; top:0; bottom:0; pointer-events:none; }
.sl-zn { position:absolute; left:0; top:9px; height:5px; background:${T.verde}; opacity:.22; border-radius:3px; z-index:1; }
.sl-mk { position:absolute; top:17px; transform:translateX(-50%); display:flex; flex-direction:column; align-items:center; gap:1px; z-index:3; }
.sl-mk i { width:0; height:0; border-left:5px solid transparent; border-right:5px solid transparent; border-bottom:6px solid ${T.verde}; }
.sl-mk b { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:9.5px; font-weight:700; color:${T.verde}; white-space:nowrap; }
.sl-nt { display:flex; flex-direction:column; align-items:flex-start; gap:8px; font-size:11.5px; line-height:1.5; color:${T.gris}; border-left:2px solid ${T.verde}; padding-left:10px; margin-top:2px; }
.sl-nt b { color:${T.verde}; }
.sl-bt { border:1px solid ${T.verde}; background:${T.verdeBg}; color:${T.verde}; border-radius:2px; padding:6px 10px; font:inherit; font-size:11.5px; font-weight:600; cursor:pointer; }
.sl-bt:hover { background:${T.verde}; color:${T.blanco}; }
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
.tabla tfoot td { border-top:1px solid ${T.linea}; border-bottom:0; font-weight:700; padding-top:11px; }
.tabla tfoot td:first-child { color:${T.tinta}; }
.tabla tr.gracia td { color:${T.ambar}; }
.tabla-sc { max-height:360px; overflow:auto; border:1px solid ${T.linea}; border-radius:2px; padding:0 12px; margin-top:12px; }
.tabla-sc.auto { max-height:none; margin-top:0; border:0; padding:0; overflow-x:auto; }
.tabla.compacta { font-size:12px; }
.tabla.compacta th, .tabla.compacta td { white-space:nowrap; }
.tabla.compacta th { font-size:9.5px; letter-spacing:.06em; padding-bottom:7px; }
.tabla.compacta td { padding:7px 0; }
.tabla.compacta th + th, .tabla.compacta td + td { padding-left:14px; }
.tabla.compacta tfoot td { padding-top:9px; }
.tabla-sc .tabla th { position:sticky; top:0; background:${T.blanco}; padding-top:10px; z-index:1; }

.kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(162px,1fr)); gap:10px; margin-bottom:18px; }
.kp { border:1px solid ${T.linea}; border-left:3px solid ${T.tinta}; border-radius:2px; padding:11px 13px; display:flex; flex-direction:column; gap:3px; }
.kp-lb { font-size:10.5px; text-transform:uppercase; letter-spacing:.1em; color:${T.gris}; }
.kp-vl { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:18px; font-weight:700; line-height:1.2; overflow-wrap:anywhere; }
.kp-nt { font-size:11px; color:${T.gris}; line-height:1.4; }

.sync { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; border:1px solid ${T.linea}; border-left:3px solid ${T.lima}; border-radius:2px; padding:12px 14px; margin-top:16px; font-size:12.5px; line-height:1.55; color:${T.gris}; }
.sync b { font-family:'JetBrains Mono',ui-monospace,monospace; color:${T.tinta}; }
.sync button { border:1px solid ${T.tinta}; background:${T.tinta}; color:${T.papel}; border-radius:2px; padding:8px 12px; font:inherit; font-size:12px; cursor:pointer; white-space:nowrap; }
.sync button:hover { background:${T.blanco}; color:${T.tinta}; }

.tg-bt.col { flex-direction:column; }
.tg-bt.col button { text-align:left; }
.liga-bx { border:1px solid ${T.linea}; border-left:3px solid ${T.lima}; border-radius:2px; padding:14px; margin-top:18px; background:#FCFCF9; }
.lg-hd { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:12px; }
.lg-tt { font-size:13px; font-weight:600; }
.lg-hd .tg-bt { flex:none; }
.lg-hd .tg-bt button { min-width:56px; flex:none; }
.liga-bx .campo { margin-bottom:12px; }
.enlace-bt { display:flex; flex-direction:column; align-items:flex-start; gap:8px; margin-bottom:16px; }
.enlace-bt button { border:1px solid ${T.linea}; background:${T.blanco}; border-radius:2px; padding:7px 11px; font:inherit; font-size:12px; cursor:pointer; color:${T.tinta}; }
.enlace-bt button:hover { border-color:${T.tinta}; }
.enlace-bt .tg-bt { width:100%; }
.dg-rw.apagado span { color:#B3B2AB; }
.dg-rw.apagado b { color:#B3B2AB; }
.dg-rw.apagado em { color:#B3B2AB; background:#F4F3EE; border-radius:20px; padding:2px 7px; }
.dg-ed .campo-lb { margin-bottom:8px; }
.dg-cp { margin-top:14px; }
.dos { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.vinculo { margin:-6px 0 16px; }
.cv-lista { display:grid; gap:12px; margin-bottom:14px; }
.cv-it { border:1px solid ${T.linea}; border-left:3px solid ${T.tinta}; border-radius:2px; padding:12px 14px; }
.cv-hd { display:flex; align-items:center; gap:8px; margin-bottom:10px; }
.cv-nm { flex:1; min-width:0; border:0; border-bottom:1px solid ${T.linea}; background:transparent; font:inherit; font-size:13.5px; font-weight:600; color:${T.tinta}; padding:4px 0; }
.cv-nm:focus { outline:none; border-bottom-color:${T.tinta}; }
.cv-nm::placeholder { color:#B3B2AB; font-weight:400; }
.cv-x { width:26px; height:26px; flex:none; border:1px solid ${T.linea}; background:${T.blanco}; border-radius:2px; font-size:16px; line-height:1; color:${T.gris}; cursor:pointer; }
.cv-x:hover { border-color:${T.rojo}; color:${T.rojo}; }
.cv-gr { display:grid; grid-template-columns:1.4fr 1fr 1fr; gap:8px; }
.cv-cp { display:flex; flex-direction:column; gap:4px; min-width:0; }
.cv-cp > span:first-child { font-size:10px; text-transform:uppercase; letter-spacing:.08em; color:${T.gris}; font-weight:600; }
.cv-cp .campo-in input { font-size:14px; padding:7px 9px; }
.cv-cp .campo-pf { font-size:14px; padding-left:9px; }
.cv-cp .campo-un { padding:0 8px; font-size:11px; }
.cv-ft { display:flex; align-items:baseline; justify-content:space-between; gap:10px; margin-top:10px; padding-top:9px; border-top:1px solid #F0EEE7; font-size:11.5px; color:${T.gris}; }
.cv-ft b { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:13px; color:${T.tinta}; white-space:nowrap; }
.cv-vacio { border:1px dashed ${T.linea}; border-radius:2px; padding:16px; font-size:12.5px; line-height:1.55; color:${T.gris}; margin-bottom:14px; }
.cv-manual { border:1px solid ${T.linea}; border-left:3px solid ${T.lima}; border-radius:2px; padding:14px; margin-top:14px; }
.cv-manual .campo-nt { margin-bottom:12px; }
.dg-rw.sangrado { border:1px solid ${T.linea}; border-radius:2px; margin-bottom:12px; background:${T.blanco}; }
.dg-cp .tg-bt { margin-bottom:14px; }
.dg-cp .campo-nt { margin-bottom:10px; }
.dg-nt { padding-bottom:14px; }
.proy { margin-top:20px; padding-top:18px; border-top:1px solid ${T.linea}; }
.proy h3 { font-family:'Space Grotesk',Inter,sans-serif; font-size:12px; text-transform:uppercase; letter-spacing:.12em; color:${T.gris}; margin:0 0 8px; font-weight:600; }
.proy-og { font-size:12px; line-height:1.55; color:${T.gris}; margin:0 0 12px; max-width:70ch; }
.proy-og b { color:${T.tinta}; font-weight:600; }
.proy-en { font-style:normal; font-size:9px; text-transform:uppercase; letter-spacing:.08em; background:${T.tinta}; color:${T.lima}; border-radius:20px; padding:2px 6px; margin-left:7px; vertical-align:1px; }
.tabla tr.sel td { background:#FAFAE8; font-weight:600; }
.tabla tr.sel td:first-child { color:${T.tinta}; }

.migra { display:flex; gap:12px; flex-wrap:wrap; margin:18px 0; }
.mg-bl { flex:1; min-width:200px; border:1px solid ${T.linea}; border-radius:2px; padding:10px 12px; display:flex; align-items:center; gap:8px; background:${T.blanco}; font:inherit; text-align:left; cursor:pointer; }
.mg-bl:hover { border-color:${T.tinta}; }
.mg-lb { font-size:10px; text-transform:uppercase; letter-spacing:.07em; color:${T.gris}; flex:1; }
.mg-vl { font-size:16px; font-weight:700; }
.mg-ar { color:#B3B2AB; font-size:12px; }
.mg-q { width:16px; height:16px; flex:none; margin-left:2px; display:flex; align-items:center; justify-content:center; border:1px solid ${T.linea}; border-radius:50%; font-size:9.5px; font-weight:700; color:#B3B2AB; }
.mg-bl:hover .mg-q { border-color:${T.tinta}; color:${T.tinta}; }
.mg-ay { display:block; font-size:11.5px; color:${T.gris}; margin:-8px 0 18px; }

.veredicto { border:1px solid; border-left-width:4px; border-radius:2px; padding:16px 18px; }
.vr-tt { font-family:'Space Grotesk',sans-serif; font-size:19px; font-weight:700; }
.veredicto p { margin:6px 0 12px; font-size:13.5px; line-height:1.55; color:#33322E; }
.vr-ch { display:flex; gap:8px; flex-wrap:wrap; }
.chip { display:flex; align-items:center; gap:6px; border:1px solid; border-radius:20px; padding:4px 11px; font-size:11.5px; font-weight:600; background:${T.blanco}; }
.chip-bt { cursor:pointer; font-family:inherit; }
.chip-bt:hover { background:${T.tinta}; border-color:${T.tinta} !important; color:${T.papel} !important; }
.chip-bt:hover em { border-color:${T.papel} !important; }
.chip-bt em { font-style:normal; font-size:9.5px; font-weight:700; width:14px; height:14px; border:1px solid; border-radius:50%; display:flex; align-items:center; justify-content:center; opacity:.75; }
.vr-ay { display:block; margin-top:10px; font-size:11px; color:${T.gris}; }

.modal-bg { position:fixed; inset:0; background:rgba(11,11,12,.55); display:flex; align-items:center; justify-content:center; padding:20px; z-index:50; }
.modal { position:relative; background:${T.blanco}; border:1px solid ${T.linea}; border-radius:3px; width:100%; max-width:620px; max-height:88vh; overflow:auto; box-shadow:0 20px 60px rgba(11,11,12,.28); }
.md-x { position:absolute; top:10px; right:10px; width:30px; height:30px; border:1px solid ${T.linea}; background:${T.blanco}; border-radius:2px; font-size:18px; line-height:1; cursor:pointer; color:${T.gris}; }
.md-x:hover { border-color:${T.tinta}; color:${T.tinta}; }
.md-hd { border-bottom:1px solid; border-left:3px solid; padding:18px 52px 16px 20px; display:flex; flex-direction:column; gap:3px; }
.md-kb { font-family:'Space Grotesk',Inter,sans-serif; font-size:16px; font-weight:700; letter-spacing:-0.01em; }
.md-st { font-size:11.5px; color:${T.gris}; }
.md-vl { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:30px; font-weight:700; line-height:1.15; margin-top:6px; }
.md-sm { display:flex; align-items:center; gap:6px; font-size:11.5px; font-weight:600; }
.md-sm i { width:7px; height:7px; border-radius:50%; display:inline-block; flex:none; }
.md-bd { padding:18px 20px 20px; }
.md-pq { font-size:13.5px; line-height:1.65; margin:0 0 16px; color:#33322E; }
.md-cr { border:1px solid ${T.linea}; border-radius:2px; }
.md-cr-tt { display:block; font-size:10px; text-transform:uppercase; letter-spacing:.12em; color:${T.gris}; font-weight:600; padding:10px 13px 8px; border-bottom:1px solid #F0EEE7; }
.md-cr-rw { display:flex; align-items:baseline; gap:9px; padding:9px 13px; font-size:12px; line-height:1.5; border-bottom:1px solid #F0EEE7; color:${T.gris}; }
.md-cr-rw:last-child { border-bottom:0; }
.md-cr-rw i { width:7px; height:7px; border-radius:50%; flex:none; position:relative; top:4px; }
.md-cr-rw b { font-family:'JetBrains Mono',ui-monospace,monospace; font-size:11.5px; flex:none; min-width:104px; color:${T.tinta}; }
.md-cr-rw.on { background:#FAFAF7; color:${T.tinta}; font-weight:500; }
.md-qh { margin-top:16px; border-left:2px solid ${T.lima}; padding-left:12px; }
.md-qh-tt { display:block; font-size:10px; text-transform:uppercase; letter-spacing:.12em; color:${T.gris}; font-weight:600; margin-bottom:5px; }
.md-qh p { margin:0; font-size:12.5px; line-height:1.6; }

.ft { border-top:1px solid ${T.linea}; padding:18px 28px; text-align:center; font-size:11px; letter-spacing:.14em; text-transform:uppercase; color:${T.gris}; }

@media (max-width: 900px) {
  .grid { grid-template-columns:1fr; }
  .dos { grid-template-columns:1fr; }
  .cinta { grid-template-columns:repeat(2,1fr); }
  .ci-it { border-bottom:1px solid ${T.linea}; }
  .hd h1 { font-size:24px; }
  .hd-lf { gap:14px; }
  .hd-logo { height:34px; }
  .hd-sep { display:none; }
}
@media (prefers-reduced-motion: reduce) { .app * { transition:none !important; animation:none !important; } }
`;
