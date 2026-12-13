export interface StagedItemData {
  id: string
  catalog_sku: string
  position: [number, number, number] // x, y, z
  rotation_y: number
  scale: number
  material_override?: string
  name: string
  value: number
  width: number
  depth: number
}

export interface RoomState {
  photoUrl: string | null
  depthMapUrl: string | null
  photoOpacity: number
  perspectivePitch: number
  items: StagedItemData[]
  selectedId: string | null
  gridSnap: boolean
  walkwayClear: boolean
}

export const FURNITURE_CATALOG = [
  { sku: 'sofa-3seat', name: '3-Seat Sofa', width: 2.2, depth: 0.9, value: 1200, color: '#E5E7EB' },
  { sku: 'coffee-table', name: 'Walnut Coffee Table', width: 1.2, depth: 0.6, value: 350, color: '#8B5A2B' },
  { sku: 'lounge-chair', name: 'Boucle Lounge Chair', width: 0.8, depth: 0.8, value: 480, color: '#F5F5F4' },
  { sku: 'area-rug', name: 'Jute Area Rug', width: 2.0, depth: 1.5, value: 180, color: '#D4A574' },
  { sku: 'floor-lamp', name: 'Brass Arc Floor Lamp', width: 0.4, depth: 0.4, value: 220, color: '#D4AF37' },
  { sku: 'plant-fig', name: 'Fiddle Leaf Fig', width: 0.5, depth: 0.5, value: 90, color: '#22C55E' },
  { sku: 'dining-table', name: 'Dining Table', width: 1.8, depth: 0.9, value: 650, color: '#A78BFA' },
  { sku: 'platform-bed', name: 'Platform Bed', width: 2.0, depth: 1.6, value: 900, color: '#F3F4F6' },
] as const

export type CatalogSku = typeof FURNITURE_CATALOG[number]['sku']

export function getCatalogItem(sku: string) {
  return FURNITURE_CATALOG.find(item => item.sku === sku)
}
