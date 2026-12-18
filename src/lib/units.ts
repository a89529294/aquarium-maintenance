// Pure helpers — no db imports, safe for client bundles.

// Volume is derived from dimensions: cm³ / 1000 = liters
export function tankVolumeLiters(tank: {
  lengthCm: number | null
  widthCm: number | null
  heightCm: number | null
}) {
  const { lengthCm, widthCm, heightCm } = tank
  if (lengthCm === null || widthCm === null || heightCm === null) return null
  return Math.round((lengthCm * widthCm * heightCm) / 1000)
}
