/**
 * Valores de movimiento de toda la app. Ningún componente escribe duraciones ni muelles sueltos.
 * Por defecto sin rebote; el rebote se reserva para lo que el usuario lanza o gira con el dedo.
 */
export const springs = {
  /** Indicadores de menú y pestañas, botones. */
  snappy: { type: "spring", bounce: 0, duration: 0.35 },
  /** Ventanas y hojas que se asientan. */
  gentle: { type: "spring", bounce: 0, duration: 0.45 },
  /** Carta del jugador: gira con algo de inercia. */
  flip: { type: "spring", bounce: 0.18, duration: 0.7 },
  /** La carta siguiendo al puntero. */
  follow: { stiffness: 220, damping: 24, mass: 0.6 },
} as const;

export const fades = {
  fast: { duration: 0.15 },
} as const;
