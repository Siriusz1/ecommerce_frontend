// Não há banco de verdade para avisar que o PIX caiu: a tela confirma o pagamento (no backend) este tempo depois de o código
// ser copiado, porque quem copia está indo pagar no app do banco.
export const PIX_DEMO_CONFIRMATION_MS = 6000

// 1659000 ms -> "27:39"
export function formatCountdown(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
