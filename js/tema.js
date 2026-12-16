// Aplica o tema salvo antes de desenhar a página, para não piscar. O padrão é o claro, como na página da PSAI.
try { if (localStorage.getItem('psai.tema') === 'escuro') { document.documentElement.dataset.tema = 'escuro'; document.querySelector('meta[name=theme-color]').content = '#080b17'; } } catch { /* sem armazenamento */ }
