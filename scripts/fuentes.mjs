// Fuentes del monitor. Para agregar un medio: copia una línea y cambia nombre y dominio.
const GN = q =>
  'https://news.google.com/rss/search?q=' + encodeURIComponent(q) + '&hl=es-419&gl=CL&ceid=CL:es-419';

const LABORAL =
  '(trabajadores OR trabajadoras OR sindicato OR huelga OR paro OR despidos OR "Dirección del Trabajo" OR "ministro del Trabajo" OR laboral)';

export const TEMAS = [
  { id: 'general', nombre: 'Laboral general', q: LABORAL + ' Chile when:2d' },
  { id: 'huelgas', nombre: 'Huelgas y sindicatos', q: '(huelga OR paro OR sindicato OR "negociación colectiva" OR federación) trabajadores Chile when:2d' },
  { id: 'despidos', nombre: 'Despidos y cierres', q: '(despidos OR desvinculaciones OR "cierre de planta" OR "cierra sus puertas") trabajadores Chile when:2d' },
  { id: 'leyes', nombre: 'Gobierno y leyes', q: '(Schalper OR "reforma laboral" OR "40 horas" OR "Código del Trabajo" OR "ministerio del Trabajo" OR "contrato por horas") when:2d' },
  { id: 'pensiones', nombre: 'Pensiones y AFP', q: '(AFP OR pensiones OR "reforma previsional" OR PGU) Chile when:2d' },
  { id: 'bolsillo', nombre: 'Empleo, sueldos y precios', q: '(desempleo OR desocupación OR "sueldo mínimo" OR "salario mínimo" OR remuneraciones OR IPC) Chile when:2d' },
  { id: 'accidentes', nombre: 'Accidentes laborales', q: '("accidente laboral" OR "muere trabajador" OR "trabajador muere" OR "seguridad laboral" OR SUSESO) Chile when:2d' },
  { id: 'kast', nombre: 'Gobierno de Kast', q: 'Kast (trabajadores OR empleo OR laboral OR sindicatos) when:2d' },
].map(t => ({ ...t, url: GN(t.q), tipo: 'tema' }));

const ALT = [
  ['El Siglo', 'elsiglo.cl'], ['Radio Nuevo Mundo', 'radionuevomundo.cl'], ['El Desconcierto', 'eldesconcierto.cl'],
  ['Diario U. de Chile', 'radio.uchile.cl'], ['El Ciudadano', 'elciudadano.com'], ['Resumen', 'resumen.cl'],
  ['Interferencia', 'interferencia.cl'], ['El Mostrador', 'elmostrador.cl'],
];
const GRANDES = [
  ['BioBioChile', 'biobiochile.cl'], ['Cooperativa', 'cooperativa.cl'], ['La Tercera', 'latercera.com'],
  ['Emol', 'emol.com'], ['T13', 't13.cl'], ['24 Horas', '24horas.cl'], ['CNN Chile', 'cnnchile.com'],
  ['ADN Radio', 'adnradio.cl'], ['Diario Financiero', 'df.cl'], ['Soy Chile (regiones)', 'soychile.cl'],
  ['The Clinic', 'theclinic.cl'],
];

export const MEDIOS = [
  ...ALT.map(([n, d]) => ({ id: d, nombre: n, grupo: 'alternativo', url: GN(LABORAL + ` site:${d} when:7d`) })),
  ...GRANDES.map(([n, d]) => ({ id: d, nombre: n, grupo: 'grande', url: GN(LABORAL + ` site:${d} when:2d`) })),
  // CIPER publica poco: se trae todo lo suyo
  { id: 'ciperchile.cl', nombre: 'CIPER', grupo: 'alternativo', url: GN('site:ciperchile.cl when:14d') },
  { id: 'ciper-directo', nombre: 'CIPER', grupo: 'alternativo', url: 'https://www.ciperchile.cl/feed/' },
].map(m => ({ ...m, tipo: 'medio' }));

// Palabras para clasificar y puntuar (filtro del plan editorial)
export const CLAVES = {
  huelgas: ['huelga', 'paro', 'sindicato', 'negociación colectiva', 'federación', 'piquete', 'movilización'],
  despidos: ['despid', 'desvincul', 'cierre de planta', 'cierre de faena', 'cierra su planta', 'cierra sus puertas', 'cierre de la planta', 'quiebra', 'recorte de personal', 'reducción de personal', 'cesantes', 'pierden su empleo'],
  leyes: ['reforma laboral', '40 horas', 'código del trabajo', 'proyecto de ley', 'contrato por horas', 'dirección del trabajo', 'ministro del trabajo', 'ministra del trabajo', 'schalper', 'senado', 'cámara'],
  pensiones: ['afp', 'afps', 'pensión', 'pensiones', 'pgu', 'previsional', 'jubil'],
  bolsillo: ['desempleo', 'desocupa', 'sueldo', 'salario', 'remunera', 'ipc', 'inflación', 'alza de precios', 'costo de la vida', 'ine'],
  accidentes: ['accidente laboral', 'accidente del trabajo', 'accidente en faena', 'trabajador muere', 'muere trabajador', 'murió un trabajador', 'trabajador murió', 'trabajador fallece', 'fallece trabajador', 'trabajadora muere', 'seguridad laboral', 'suseso', 'mutual de seguridad'],
  kast: ['kast', 'schalper', 'gobierno', 'ministro', 'ministra', 'quiroz', 'la moneda'],
};

// Medios que Google mete pero no son chilenos o no sirven. Agrega nombres aquí (tal como aparecen en la app).
export const EXCLUIR_MEDIOS = ['Proceso Digital', 'Dosya Haber', 'La Prensa de Honduras', 'El Heraldo', 'Infobae', 'Swissinfo', 'SWI swissinfo.ch'];
