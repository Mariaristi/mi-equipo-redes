// Perplexity Search API (opcional, de pago por uso). https://docs.perplexity.ai/docs/search/quickstart
import { llave, SERVICIOS } from '../config.mjs';
import { ErrorConector, pedir } from './http.mjs';

export async function buscar(pregunta, { cuantos = 8, desde = 'week' } = {}) {
  const clave = llave('PERPLEXITY_API_KEY');
  if (!clave) throw new ErrorConector('Falta conectar Perplexity.', { codigo: 409 });
  const r = await pedir(`${SERVICIOS.perplexity}/search`, {
    servicio: 'Perplexity', method: 'POST', headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query: pregunta, max_results: cuantos, country: 'CO', search_recency_filter: desde }),
  });
  if (r.estado === 401) throw new ErrorConector('Perplexity no aceptó la llave.', { codigo: 401 });
  if (r.estado === 402 || r.estado === 429) throw new ErrorConector('Perplexity no dio más búsquedas: revisa tu saldo o espera un momento.', { codigo: 429, reintentar: true });
  if (!r.ok) throw new ErrorConector(`Perplexity respondió: ${r.cuerpo?.error?.message || r.estado}`);
  return (r.cuerpo.results || []).map((x) => ({ titulo: x.title, url: x.url, resumen: String(x.snippet || '').replace(/[#*_\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 280), publicado: x.date ? new Date(`${x.date}T12:00:00Z`).toISOString() : null }));
}

export async function probar() {
  const r = await buscar('novedades de inteligencia artificial', { cuantos: 1 });
  return { detalle: r.length ? 'Responde bien. Cada búsqueda cuesta alrededor de medio centavo de dólar.' : 'La llave sirve, aunque no devolvió resultados.' };
}
