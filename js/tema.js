// Aplica o tema salvo antes de desenhar a página, para não piscar.
try { document.documentElement.dataset.tema = localStorage.getItem('psai.tema') || 'escuro'; } catch { /* sem armazenamento */ }
