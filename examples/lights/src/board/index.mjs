export function toggle(board, index) {
  if (board.length !== 9 || !Number.isInteger(index) || index < 0 || index > 8)
    throw new RangeError('invalid board or index')
  return board.map((lit, i) => {
    const distance = Math.abs(i%3 - index%3) + Math.abs(Math.floor(i/3) - Math.floor(index/3))
    return distance <= 1 ? !lit : lit
  })
}
export const solved = board => board.length === 9 && !board.some(Boolean)
