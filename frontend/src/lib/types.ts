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
  { sku: 'sofa-3seat', name: 'Cloud 3-Seater Sofa', width: 2.2, depth: 0.9, value: 1850, color: '#E5E7EB' },
  { sku: 'coffee-table', name: 'Sculpted Coffee Table', width: 1.2, depth: 0.7, value: 540, color: '#8B5A2B' },
  { sku: 'lounge-chair', name: 'Bouclé Lounge Chair', width: 0.85, depth: 0.85, value: 780, color: '#F5F5F4' },
  { sku: 'area-rug', name: 'Hand-Loomed Area Rug', width: 2.8, depth: 2.0, value: 490, color: '#D4A574' },
  { sku: 'floor-lamp', name: 'Brass Arc Floor Lamp', width: 0.5, depth: 0.5, value: 360, color: '#D4AF37' },
  { sku: 'plant-fig', name: 'Fiddle Leaf Fig & Planter', width: 0.65, depth: 0.65, value: 220, color: '#22C55E' },
  { sku: 'dining-table', name: 'Fluted Media Credenza', width: 1.8, depth: 0.48, value: 1120, color: '#A78BFA' },
  { sku: 'platform-bed', name: 'Architectural Queen Bed', width: 1.7, depth: 2.1, value: 2100, color: '#F3F4F6' },
] as const

export type CatalogSku = typeof FURNITURE_CATALOG[number]['sku']

export function getCatalogItem(sku: string) {
  return FURNITURE_CATALOG.find(item => item.sku === sku)
}
