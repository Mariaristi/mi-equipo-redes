// Quién es quién. Cada agente tiene un solo oficio y una sala que también es una pantalla del panel.
export const AGENTES = [
  { id: 'abril', nombre: 'Abril', oficio: 'Dirección', hace: 'Arma la semana y reparte el trabajo', vista: 'calendario', color: '#E5A91F' },
  { id: 'simon', nombre: 'Simón', oficio: 'Radar', hace: 'Busca novedades y te dice cuáles sirven', vista: 'radar', color: '#2E7DBF' },
  { id: 'greta', nombre: 'Greta', oficio: 'Referentes', hace: 'Desarma los videos que te gustan', vista: 'referentes', color: '#D94F73' },
  { id: 'tomas', nombre: 'Tomás', oficio: 'Guiones', hace: 'Escribe guiones con tu voz', vista: 'guiones', color: '#F0682C' },
  { id: 'vera', nombre: 'Vera', oficio: 'Edición', hace: 'Edita tus videos y saca la versión de cada red', vista: 'montaje', color: '#7A5CCB' },
  { id: 'luna', nombre: 'Luna', oficio: 'Historias', hace: 'Mantiene vivas las historias', vista: 'historias', color: '#EE8DB4' },
  { id: 'pipe', nombre: 'Pipe', oficio: 'Comunidad', hace: 'Propone respuestas a los comentarios', vista: 'comentarios', color: '#35A06B' },
  { id: 'julia', nombre: 'Julia', oficio: 'LinkedIn', hace: 'Convierte lo que haces en publicaciones', vista: 'linkedin', color: '#27597F' },
  { id: 'iris', nombre: 'Iris', oficio: 'Estadísticas', hace: 'Lee tus números y dice qué repetir', vista: 'estadisticas', color: '#1D9C97' },
  { id: 'olmo', nombre: 'Olmo', oficio: 'Estilo', hace: 'Cuida que todo suene a ti', vista: 'estilo', color: '#97683C' },
];
export const RED = { tiktok: 'TikTok', instagram: 'Instagram', linkedin: 'LinkedIn' };
export const agente = (id) => AGENTES.find((a) => a.id === id);

// Cada tipo de encargo le toca a una sola persona del equipo.
export const TIPOS_ENCARGO = {
  semana: { agente: 'abril', nombre: 'Armar la semana' },
  radar: { agente: 'simon', nombre: 'Investigar un tema' },
  referencia: { agente: 'greta', nombre: 'Desarmar un video' },
  guion: { agente: 'tomas', nombre: 'Escribir un guion' },
  edicion: { agente: 'vera', nombre: 'Marcar la edición' },
  montaje: { agente: 'vera', nombre: 'Editar un video' },
  historias: { agente: 'luna', nombre: 'Preparar historias' },
  respuestas: { agente: 'pipe', nombre: 'Proponer respuestas' },
  linkedin: { agente: 'julia', nombre: 'Escribir para LinkedIn' },
  metricas: { agente: 'iris', nombre: 'Leer los números' },
  estilo: { agente: 'olmo', nombre: 'Afinar tu estilo' },
  libre: { agente: 'abril', nombre: 'Pedido libre' },
};
