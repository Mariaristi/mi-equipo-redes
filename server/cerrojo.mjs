// El panel solo ejecuta su propio código, y ninguna otra página puede mostrarlo dentro de sí para robarte un clic.
// La versión de ejemplo lleva el mismo cerrojo en internet: está copiado en vercel.json y una prueba revisa que sean iguales.
export const CERROJO = ["default-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com", "img-src 'self' data: blob: https:", "media-src 'self' blob: https:",
  'frame-src https://www.tiktok.com https://www.instagram.com https://www.youtube-nocookie.com', "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'"].join('; ');
