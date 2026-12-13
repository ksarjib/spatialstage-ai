import { StagedItemData } from '../lib/types'
import { Copy, Trash2, CheckCircle, AlertTriangle } from 'lucide-react'

interface InspectorSidebarProps {
  collapsed: boolean
  selectedItem: StagedItemData | null
  items: StagedItemData[]
  onUpdateItem: (id: string, updates: Partial<StagedItemData>) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  photoUrl: string | null
  photoOpacity: number
  perspectivePitch: number
  onPhotoOpacityChange: (v: number) => void
  onPerspectivePitchChange: (v: number) => void
  walkwayClear: boolean
}

const COLORS = ['#E5E7EB', '#F5F5F4', '#D4A574', '#8B5A2B', '#D4AF37', '#22C55E', '#A78BFA', '#0F172A']

const ROTATIONS = [-45, -15, 15, 45, 90]

export default function InspectorSidebar({
  collapsed,
  selectedItem,
  items,
  onUpdateItem,
  onDuplicate,
  onDelete,
  photoUrl,
  photoOpacity,
  perspectivePitch,
  onPhotoOpacityChange,
  onPerspectivePitchChange,
  walkwayClear,
}: InspectorSidebarProps) {
  if (collapsed) return null

  const totalValue = items.reduce((sum, item) => sum + item.value, 0)

  return (
    <aside className="w-[230px] bg-white border-l border-[#E2E8F0] flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-[#E2E8F0]">
        <h2 className="text-sm font-semibold text-[#0F172A]">Object Inspector</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {selectedItem ? (
          <>
            <div>
              <div className="text-xs font-medium text-[#0F172A] mb-1">{selectedItem.name}</div>
              <div className="text-[10px] text-[#64748B]">SKU: {selectedItem.catalog_sku}</div>
            </div>

            {/* Position */}
            <div>
              <label className="text-xs font-medium text-[#0F172A] block mb-2">Position (m)</label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-[#64748B]">X</span>
                  <input
                    type="number"
                    step={0.25}
                    value={selectedItem.position[0].toFixed(2)}
                    onChange={(e) => {
                      const x = parseFloat(e.target.value) || 0
                      onUpdateItem(selectedItem.id, {
                        position: [x, selectedItem.position[1], selectedItem.position[2]],
                      })
                    }}
                    className="w-full text-xs p-1.5 border border-[#E2E8F0] rounded"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-[#64748B]">Z</span>
                  <input
                    type="number"
                    step={0.25}
                    value={selectedItem.position[2].toFixed(2)}
                    onChange={(e) => {
                      const z = parseFloat(e.target.value) || 0
                      onUpdateItem(selectedItem.id, {
                        position: [selectedItem.position[0], selectedItem.position[1], z],
                      })
                    }}
                    className="w-full text-xs p-1.5 border border-[#E2E8F0] rounded"
                  />
                </div>
              </div>
            </div>

            {/* Rotation */}
            <div>
              <label className="text-xs font-medium text-[#0F172A] block mb-2">Y Rotation</label>
              <div className="flex flex-wrap gap-1">
                {ROTATIONS.map((deg) => (
                  <button
                    key={deg}
                    onClick={() => onUpdateItem(selectedItem.id, { rotation_y: selectedItem.rotation_y + deg })}
                    className="text-[10px] px-2 py-1 bg-[#FAFAFA] border border-[#E2E8F0] rounded hover:bg-[#F1F5F9]"
                  >
                    {deg > 0 ? '+' : ''}{deg}°
                  </button>
                ))}
              </div>
              <div className="text-[10px] text-[#64748B] mt-1">Current: {selectedItem.rotation_y.toFixed(0)}°</div>
            </div>

            {/* Color swatches */}
            <div>
              <label className="text-xs font-medium text-[#0F172A] block mb-2">Material / Upholstery</label>
              <div className="flex flex-wrap gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => onUpdateItem(selectedItem.id, { material_override: c })}
                    className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: c, outline: selectedItem.material_override === c ? '2px solid #38BDF8' : 'none' }}
                  />
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => onDuplicate(selectedItem.id)}
                className="flex-1 flex items-center justify-center gap-1 text-xs py-1.5 border border-[#E2E8F0] rounded hover:bg-[#FAFAFA]"
              >
                <Copy size={12} /> Duplicate
              </button>
              <button
                onClick={() => onDelete(selectedItem.id)}
                className="flex-1 flex items-center justify-center gap-1 text-xs py-1.5 border border-red-200 text-red-600 rounded hover:bg-red-50"
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
          </>
        ) : (
          <div className="text-xs text-[#64748B] text-center py-8">
            Select an object in the viewport
          </div>
        )}

        {/* Photo calibration */}
        {photoUrl && (
          <div className="pt-4 border-t border-[#E2E8F0]">
            <label className="text-xs font-medium text-[#0F172A] block mb-3">Room Photo Calibration</label>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-[10px] text-[#64748B] mb-1">
                  <span>Opacity</span>
                  <span>{Math.round(photoOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={photoOpacity}
                  onChange={(e) => onPhotoOpacityChange(parseFloat(e.target.value))}
                  className="w-full accent-[#38BDF8]"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-[#64748B] mb-1">
                  <span>Perspective Pitch</span>
                  <span>{perspectivePitch.toFixed(0)}°</span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={perspectivePitch}
                  onChange={(e) => onPerspectivePitchChange(parseFloat(e.target.value))}
                  className="w-full accent-[#38BDF8]"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Staging Summary */}
      <div className="p-4 border-t border-[#E2E8F0] bg-[#FAFAFA]">
        <div className="text-xs font-medium text-[#0F172A] mb-2">Staging Summary</div>
        <div className="space-y-1.5 text-[11px]">
          <div className="flex justify-between">
            <span className="text-[#64748B]">Items</span>
            <span className="font-medium">{items.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Est. Value</span>
            <span className="font-medium">${totalValue.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-[#64748B]">36" Clearance</span>
            {walkwayClear ? (
              <span className="flex items-center gap-1 text-emerald-600">
                <CheckCircle size={12} /> Pass
              </span>
            ) : (
              <span className="flex items-center gap-1 text-amber-600">
                <AlertTriangle size={12} /> Check
              </span>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}
