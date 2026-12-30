// Antes de pintar: de día o de noche, para que no haya un destello
(() => { let m = 'hora'; try { m = localStorage.getItem('luz') || 'hora'; } catch { /* sin almacenamiento */ } const h = new Date().getHours(); document.documentElement.dataset.luz = m === 'hora' ? (h >= 6 && h < 18 ? 'dia' : 'noche') : m; })();
