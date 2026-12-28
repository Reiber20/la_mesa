export function hapticScore(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(12);
    } catch {
      // Ignorar si el navegador bloquea vibración sin gesto válido
    }
  }
}

export function hapticDice(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([15, 35, 20]);
    } catch {
      // Ignorar si el navegador bloquea vibración
    }
  }
}
