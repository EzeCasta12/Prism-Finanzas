const PALETTE: string[] = [
  '#4f8ff7', // azul (acento)
  '#f472b6', // rosa
  '#fb923c', // naranja
  '#2dd4bf', // teal
  '#d6a574', // marrón
  '#4ade80', // verde
  '#38bdf8', // celeste
  '#a78bfa', // violeta
  '#facc15', // amarillo
  '#f87171' // rojo
]

function hashString(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

export function getCategoryColor(categoryName: string): string {
  const index = hashString(categoryName) % PALETTE.length
  return PALETTE[index]
}
