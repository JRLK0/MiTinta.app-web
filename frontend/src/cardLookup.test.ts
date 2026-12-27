import { describe, expect, it } from 'vitest'
import type { CatalogCard } from './catalog'
import { cardRarity, findPrintings, indexCatalog, toFilterableCard, toViewerCard } from './cardLookup'
import { EMPTY_CARD_FILTERS, filterCards } from './cardFilters'
import { matchesLibraryDeck } from './deckLibrary'
import { albumsFor, coverFor } from '../../shared/albums'

const card = (id: string, name: string, number: string, set = '1', extra: Partial<CatalogCard> = {}): CatalogCard => ({
  id, name, version: 'Snow Queen', set_code: set, set_name: 'Primer capítulo', collector_number: number,
  image_url: id + '.jpg', ink: 'Amethyst', rarity: 'Uncommon', card_type: 'Character', cost: 3,
  rules_text: 'Exert chosen character.', language: 'en', normal_price_eur: .07, foil_price_eur: 1.38, ...extra,
})

const cards = [
  card('prefijo', 'Elsa y Anna', '141'), card('segunda', 'Elsa', '41', '10'),
  card('primera', 'Elsa', '41', '2'), card('otra', 'Mickey', '41', '1'),
  card('letra', 'Stitch', '41A', 'P2'), card('tesoro', 'El tesoro de Elsa', '25'),
]
const index = indexCatalog(cards)
const quick = (q: string, count?: number) => findPrintings(index, q, count).map(item => item.id)
const filtered = (query: string) => filterCards(cards.map(toFilterableCard), { ...EMPTY_CARD_FILTERS, query }).map(item => item.id)

describe('Búsqueda rápida y catálogo', () => {
  it('ordena primero por coincidencia exacta y después por edición numérica', () => {
    expect(quick('  ELSA ')).toEqual(['primera', 'segunda', 'prefijo', 'tesoro'])
    expect(quick('Elsa', 2)).toEqual(['primera', 'segunda'])
    expect(quick('   ')).toEqual([])
  })
  it('admite acentos, guiones, nombre de edición y términos en otro orden', () => {
    expect(quick('capitulo Mickey')).toEqual(['otra'])
    expect(quick('Stitch_Snow-queen #41a')).toEqual(['letra'])
    expect(quick('Elsa #41')).toEqual(['primera', 'segunda'])
  })
  it('usa el número completo y el sufijo con # en ambos buscadores', () => {
    expect(filtered('#41a')).toEqual(['letra'])
    for (const q of ['#41', '#41A', '#141', '#41 Elsa', 'Elsa #41', '#999', 'Primer capítulo #41']) {
      expect(quick(q).sort()).toEqual(filtered(q).sort())
    }
    expect(filtered('#41')).toEqual(['segunda', 'primera', 'otra'])
  })
  it('mantiene la búsqueda en las reglas y combina número y tinta', () => {
    const data = cards.map(toFilterableCard)
    expect(filtered('chosen character')).toHaveLength(cards.length)
    expect(filterCards(data, { ...EMPTY_CARD_FILTERS, query: '#41', inks: ['RUBY'] })).toHaveLength(0)
    expect(filterCards(data, { ...EMPTY_CARD_FILTERS, query: '#41', inks: ['RUBY', 'AMETHYST'] })).toHaveLength(3)
  })
  it('conserva ambos precios para la ficha y usa el foil obligatorio en la lista', () => {
    const special = { ...cards[0], rarity: 'Enchanted', normal_price_eur: null }
    expect(toFilterableCard(special).priceEur).toBe(1.38)
    expect(toViewerCard(special)).toMatchObject({ id: special.id, normalPriceEur: null, foilPriceEur: 1.38 })
    expect(cardRarity('SUPER_RARE')).toBe('Súper rara')
    expect(cardRarity('Special')).toBe('Special')
  })
})

describe('Álbumes', () => {
  it('prefiere la portada de la edición aunque cambie el orden de entrada', () => {
    const preferred = card('portada', 'Mickey', '51')
    const data = [...cards, preferred]
    expect(coverFor('1', data)).toBe(preferred.image_url)
    expect(coverFor('1', data.reverse())).toBe(preferred.image_url)
  })
  it('nunca toma una imagen de otra edición cuando falta una portada', () => {
    const missing = card('vacia', 'Elsa', '51', '1', { image_url: null })
    expect(coverFor('1', [missing, cards[1]])).toBeNull()
    expect(coverFor('1', [missing, cards[1], cards[3]])).toBe(cards[3].image_url)
  })
  it('agrupa por edición, cuenta las cartas y ordena las promociones al final', () => {
    const albums = albumsFor(cards)
    expect(albums.map(a => a.code)).toEqual(['1', '2', '10', 'P2'])
    expect(albums[0].count).toBe(3)
    expect(albumsFor([])).toEqual([])
  })
})

describe('Buscar en Mis mazos', () => {
  const deck = { name: 'RUBÍ y acero', description: 'Acciones y objetos', format: 'infinity' as const }
  it('combina el nombre o la descripción sin acentos con el formato', () => {
    expect(matchesLibraryDeck(deck, 'all', 'rubi')).toBe(true)
    expect(matchesLibraryDeck(deck, 'infinity', 'OBJETOS')).toBe(true)
    expect(matchesLibraryDeck(deck, 'core', 'objetos')).toBe(false)
    expect(matchesLibraryDeck(deck, 'unset', '')).toBe(false)
  })
  it('incluye mazos sin descripción ni formato en sus filtros', () => {
    expect(matchesLibraryDeck({ name: 'Prueba', format: null }, 'unset', ' Prueba ')).toBe(true)
    expect(matchesLibraryDeck({ name: 'Prueba', format: null }, 'all', 'otro')).toBe(false)
  })
})
