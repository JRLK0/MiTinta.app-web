import { cardPrice, cardTitle, type CatalogCard } from './catalog'
import { normalizeFilterText, rarityKey, RARITY_OPTIONS, type FilterableCard } from './cardFilters'
import type { ViewerCard } from './CardViewer'

export function toFilterableCard(card: CatalogCard): FilterableCard {
  return { id: card.id, name: card.name, version: card.version, setCode: card.set_code, setName: card.set_name, collectorNumber: card.collector_number, ink: card.ink, rarity: card.rarity, cardType: card.card_type, cost: card.cost, priceEur: cardPrice(card), rulesText: card.rules_text }
}

export function toViewerCard(card: CatalogCard): ViewerCard {
  return { id: card.id, name: card.name, version: card.version, imageUrl: card.image_url, setCode: card.set_code,
    setName: card.set_name, collectorNumber: card.collector_number, rarity: card.rarity, ink: card.ink,
    normalPriceEur: card.normal_price_eur, foilPriceEur: card.foil_price_eur }
}

export function cardRarity(rarity: string) {
  return RARITY_OPTIONS.find(r => r.value === rarityKey(rarity))?.label ?? rarity
}

export function indexCatalog(cards: CatalogCard[]) {
  return cards.map(card => ({
    card, name: normalizeFilterText(card.name), title: normalizeFilterText(cardTitle(card)),
    set: normalizeFilterText(card.set_name + ' ' + card.set_code),
    number: normalizeFilterText(card.collector_number),
  }))
}

export function findPrintings(index: ReturnType<typeof indexCatalog>, query: string, count = 12) {
  const text = normalizeFilterText(query)
  if (!text) return []
  const terms = text.split(' ')
  const matches = []
  for (const row of index) {
    const combined = row.title + ' ' + row.set + ' ' + row.number
    if (!terms.every(t => t.startsWith('#') ? row.number === t.slice(1) : combined.includes(t))) continue
    const rank = row.name === text || row.title === text ? 0 : row.title.startsWith(text) ? 1 : row.name.includes(text) ? 2 : 3
    matches.push({ rank, card: row.card })
  }
  return matches.sort((a, b) => a.rank - b.rank ||
    a.card.set_code.localeCompare(b.card.set_code, 'es', { numeric: true }) ||
    a.card.collector_number.localeCompare(b.card.collector_number, 'es', { numeric: true }))
    .slice(0, count).map(match => match.card)
}
