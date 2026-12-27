type Printing = {
  set_code: string
  set_name: string
  collector_number: string
  image_url: string | null
  card_type: string
}
export type Album = { code: string; name: string; count: number; image: string | null }

// Use the same illustrations in the index, the public catalogue and personal sets.
// Collector numbers are independent of card name translations and of the incoming order.
const covers: Record<string, string> = {
  '1': '51', '2': '39', '3': '116', '4': '58', '5': '107', '6': '25', '7': '49',
  '8': '74', '9': '5', '10': '56', '11': '91', '12': '3', '13': '192', '14': '105',
}

export function coverFor(code: string, printings: Printing[]) {
  const available = printings.filter(card => card.set_code === code && card.image_url)
  return (available.find(card => card.collector_number === covers[code])
    ?? available.find(card => card.card_type?.toLowerCase().includes('character'))
    ?? available[0])?.image_url ?? null
}

export function albumsFor(cards: Printing[]): Album[] {
  const groups = new Map<string, Printing[]>()
  for (const card of cards) {
    const group = groups.get(card.set_code)
    if (group) group.push(card)
    else groups.set(card.set_code, [card])
  }
  return Array.from(groups, ([code, list]) => ({
    code, name: list[0].set_name, count: list.length, image: coverFor(code, list),
  })).sort((a, b) => (Number(a.code) || 10000) - (Number(b.code) || 10000) || a.code.localeCompare(b.code, 'es', { numeric: true }))
}
