// Junta las noticias laborales de los feeds, las agrupa, las puntúa y escribe docs/noticias.json.
// Uso: node scripts/actualizar.mjs   (GitHub Actions lo corre cada 30 minutos)
import { readFile, writeFile } from 'node:fs/promises';
import { TEMAS, MEDIOS, CLAVES, EXCLUIR_MEDIOS } from './fuentes.mjs';

const SALIDA = new URL('../docs/noticias.json', import.meta.url);
const DIAS = 7;
const MAX = 500;

const ent = s => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
const tag = (xml, t) => { const m = xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i')); return m ? ent(m[1]) : ''; };
const sinHtml = s => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export function parsear(xml, fuente) {
  const items = [];
  for (const m of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const x = m[0];
    let titulo = tag(x, 'title');
    let medio = tag(x, 'source');
    // Google Noticias: "Titular - Medio"
    if (medio && titulo.endsWith(' - ' + medio)) titulo = titulo.slice(0, -(medio.length + 3));
    medio = medio.replace(/^[\s\-–|]+/, '').trim();
    if (!medio) medio = fuente.nombre;
    const fecha = new Date(tag(x, 'pubDate') || tag(x, 'dc:date') || Date.now());
    const link = tag(x, 'link');
    const resumen = fuente.url.includes('news.google.com') ? '' : sinHtml(tag(x, 'description')).slice(0, 280);
    if (titulo && link && !isNaN(fecha)) items.push({ titulo, medio, link, fecha: fecha.toISOString(), resumen });
  }
  return items;
}

const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const VACIAS = new Set('de la el en y a los las del que por con para un una se su al lo es no sus mas tras como sobre ante entre este esta'.split(' '));
const fichas = s => new Set(norm(s).replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !VACIAS.has(w)));
const parecido = (a, b) => { let c = 0; for (const w of a) if (b.has(w)) c++; return c / Math.min(a.size, b.size || 1); };

export function temasDe(texto) {
  const t = norm(texto);
  return Object.entries(CLAVES).filter(([, ps]) => ps.some(p => {
    const q = norm(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // palabras cortas (afp, ine, ipc, pgu) tienen que ir solas; las largas sirven como comienzo de palabra
    return new RegExp(`(^|[^a-z0-9ñ])${q}${p.length <= 4 ? '($|[^a-z0-9ñ])' : ''}`).test(t);
  })).map(([k]) => k);
}

// Filtro del plan editorial, aproximado: pega/bolsillo, cara+frase, cifra, actualidad, cobertura
export function puntuar(n, ahora = Date.now()) {
  let p = 0;
  const t = norm(n.titulo);
  if (n.temas.some(x => ['despidos', 'bolsillo', 'pensiones', 'accidentes', 'huelgas'].includes(x))) p += 2;
  if (n.temas.includes('leyes')) p += 1;
  if (n.temas.includes('kast')) p += 1; // campaña "gobierno muerto"
  if (/["“”«»]/.test(n.titulo) || /\b(dijo|afirmo|aseguro|acuso|critico|respondio)\b/.test(t)) p += 1;
  if (/\d/.test(n.titulo)) p += 1;
  const horas = (ahora - new Date(n.fecha)) / 36e5;
  p += horas < 12 ? 2 : horas < 36 ? 1 : 0;
  const cob = 1 + (n.otros?.length || 0);
  p += cob >= 4 ? 2 : cob >= 2 ? 1 : 0;
  return Math.min(10, p);
}

async function bajar(f) {
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(f.url, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; monitor-noticias/1.0)', accept: 'application/rss+xml, application/xml, text/xml' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return { f, items: parsear(await r.text(), f) };
  } catch (e) { return { f, items: [], error: String(e.message || e) }; }
  finally { clearTimeout(to); }
}

export function agrupar(lista) {
  lista.sort((a, b) => b.fecha.localeCompare(a.fecha));
  const grupos = [];
  for (const n of lista) {
    const fs = fichas(n.titulo);
    const g = grupos.find(g => g.link === n.link || norm(g.titulo) === norm(n.titulo) || (fs.size >= 4 && parecido(fs, g._f) >= 0.6));
    if (!g) { grupos.push({ ...n, otros: [], fuentes: [...(n.fuentes || [])], _f: fs }); continue; }
    for (const x of n.fuentes || []) if (!g.fuentes.includes(x)) g.fuentes.push(x);
    if (g.link !== n.link && g.medio !== n.medio && !g.otros.some(o => o.medio === n.medio)) g.otros.push({ medio: n.medio, link: n.link });
    for (const o of n.otros || []) if (o.medio !== g.medio && !g.otros.some(x => x.medio === o.medio)) g.otros.push(o);
    if (!g.resumen && n.resumen) g.resumen = n.resumen;
  }
  return grupos.map(({ _f, ...g }) => g);
}

async function main() {
  const fuentes = [...TEMAS, ...MEDIOS];
  const res = [];
  for (let i = 0; i < fuentes.length; i += 4) { // de a 4 para no saturar a Google
    res.push(...await Promise.all(fuentes.slice(i, i + 4).map(bajar)));
    await new Promise(r => setTimeout(r, 800));
  }
  let previas = [];
  try { previas = JSON.parse(await readFile(SALIDA, 'utf8')).noticias || []; } catch {}

  const nuevas0 = res.flatMap(({ f, items }) => items.map(n => ({ ...n, fuentes: [f.id] })));
  const nuevas = nuevas0.map(n => ({ ...n, medio: n.medio.replace(/^[\s\-–|]+/, '') }));
  const limite = Date.now() - DIAS * 864e5;
  const fuera = new Set(EXCLUIR_MEDIOS.map(norm));
  const todas = [...nuevas, ...previas].map(n => ({ ...n, medio: n.medio.replace(/^[\s\-–|]+/, '') })).filter(n => !fuera.has(norm(n.medio)) && new Date(n.fecha) >= limite && new Date(n.fecha) <= Date.now() + 36e5);
  const noticias = agrupar(todas).map(n => {
    const temas = temasDe(n.titulo + ' ' + (n.resumen || ''));
    const out = { ...n, temas };
    out.puntaje = puntuar(out);
    return out;
  }).slice(0, MAX);

  const estado = res.map(({ f, items, error }) => ({ id: f.id, nombre: f.nombre, tipo: f.tipo, n: items.length, error: error || null }));
  await writeFile(SALIDA, JSON.stringify({ actualizado: new Date().toISOString(), noticias, estado }));
  const malas = estado.filter(e => e.error);
  console.log(`${noticias.length} noticias, ${nuevas.length} leídas ahora, ${malas.length}/${estado.length} fuentes con error`);
  for (const e of malas) console.log('  ✗', e.nombre, e.error);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
