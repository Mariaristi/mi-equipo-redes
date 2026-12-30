// Pedidos con tiempo límite y errores que una persona pueda entender.
export class ErrorConector extends Error {
  constructor(mensaje, { codigo = 502, reintentar = false } = {}) { super(mensaje); this.codigo = codigo; this.reintentar = reintentar; }
}
// Para lo que no se debe hacer dos veces: si la conexión se cortó, no se sabe si alcanzó a llegar.
export const unaVez = async (tarea) => { try { return await tarea(); } catch (e) { if (e.reintentar && e.codigo !== 429) e.enDuda = true; throw e; } };

export async function pedir(url, { espera = 20000, servicio = 'El servicio', ...opciones } = {}) {
  let r;
  try {
    r = await fetch(url, { ...opciones, signal: AbortSignal.timeout(espera) });
  } catch (e) {
    const porTiempo = e.name === 'TimeoutError' || e.name === 'AbortError';
    throw new ErrorConector(porTiempo ? `${servicio} no respondió en ${Math.round(espera / 1000)} segundos.` : `No pude llegar a ${servicio}. Revisa tu internet.`, { reintentar: true });
  }
  const texto = await r.text();
  let cuerpo = null;
  try { cuerpo = texto ? JSON.parse(texto) : null; } catch { cuerpo = null; }
  return { ok: r.ok, estado: r.status, cabeceras: r.headers, cuerpo, texto };
}
