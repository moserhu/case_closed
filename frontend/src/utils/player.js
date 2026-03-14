export function getOrCreatePlayerId() {
  const existing = localStorage.getItem('playerId');
  if (existing) return existing;

  // Prefer crypto.randomUUID when available
  const id = (window.crypto && window.crypto.randomUUID)
    ? window.crypto.randomUUID()
    : `p_${Math.random().toString(16).slice(2)}_${Date.now()}`;

  localStorage.setItem('playerId', id);
  return id;
}
