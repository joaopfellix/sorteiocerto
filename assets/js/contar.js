// Contagem anônima de uso: avisa o servidor que algo aconteceu (um sorteio, a oferta do Pro aberta).
// Não envia nomes, lista, @ nem identificador. Se falhar, o site segue normalmente.
import { CONFIG } from './config.js';

export const faixa = (n) => (n <= 50 ? 'ate50' : n <= 300 ? '51a300' : 'mais300');

export function contar(evento, dados = {}) {
  if (!CONFIG.api || location.hostname === 'localhost') return;
  try { fetch(`${CONFIG.api}/contar`, { method: 'POST', body: JSON.stringify({ evento, ...dados }), keepalive: true }).catch(() => {}); } catch { /* segue */ }
}
