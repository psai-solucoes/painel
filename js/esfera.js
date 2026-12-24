// Esfera de pontos que gira enquanto os dados não chegam, a mesma da Central de clientes. Tela 2D com profundidade: leve e igual em qualquer aparelho.
import { mistura } from './rostos.js';
import { parado } from './movimento.js';

/** Põe a esfera dentro de `el`. Para sozinha quando o elemento sai da página. */
export function esfera(el, cor = '#2f5bff', cor2 = '#9db8ff', n = 420) {
  const c = document.createElement('canvas'), L = el.clientWidth || 132, dpr = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'), noite = document.documentElement.dataset.tema === 'escuro', quieto = parado();
  c.width = c.height = Math.round(L * dpr); c.setAttribute('aria-hidden', 'true'); el.append(c);
  const base = noite ? mistura(cor, '#ffffff', 0.12) : mistura(cor, '#0b1030', 0.08), brilho = noite ? mistura(cor2, '#ffffff', 0.72) : mistura(cor, cor2, 0.35), tons = Array.from({ length: 10 }, (_, i) => mistura(base, brilho, i / 9));
  const ouro = Math.PI * (3 - Math.sqrt(5)), P = Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * ouro; return [Math.cos(a) * r, y, Math.sin(a) * r, (i * 0.618) % 1]; });
  const nasce = performance.now();
  function quadro(agora) {
    if (!c.isConnected) return;
    const t = quieto ? 1.2 : (agora - nasce) / 1000, entra = quieto ? 1 : 1 - Math.pow(1 - Math.min(1, t / 0.7), 4), abre = entra, R = c.width * 0.4 * (0.45 + 0.55 * abre) * (1 + 0.025 * Math.sin(t * 2.1));
    const gy = t * 0.95, cy = Math.cos(gy), sy = Math.sin(gy), gx = 0.42 + 0.16 * Math.sin(t * 0.6), cx = Math.cos(gx), sx = Math.sin(gx), m = c.width / 2, u = c.width / 64;
    g.clearRect(0, 0, c.width, c.height);
    for (const [x0, y0, z0, k] of P) { // cada ponto gira, inclina e ganha tamanho e luz conforme está mais perto
      const onda = 0.5 + 0.5 * Math.sin(y0 * 5.2 - t * 3.1 + x0 * 1.4), l = onda * onda * onda * onda, r = 1 + 0.07 * l + 0.03 * Math.sin(t * 2.4 + k * 6.28);
      const x = x0 * cy + z0 * sy, z = z0 * cy - x0 * sy, y = y0 * cx - z * sx, f = (z * cx + y0 * sx + 1) / 2, s = (0.34 + 0.78 * f + 0.5 * l * f) * u * (0.6 + 0.4 * abre);
      g.globalAlpha = Math.min(1, (0.1 + 0.72 * f * f + 0.4 * l * f) * abre); g.fillStyle = tons[Math.min(9, Math.round((l * 0.85 + 0.12) * 9))];
      g.beginPath(); g.arc(m + x * r * R, m + y * r * R, s, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1; if (!quieto) requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
}
