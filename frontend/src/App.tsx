import { useState, useCallback, useRef } from 'react'
import { PanelLeft, PanelRight, Upload, Download, Image as ImageIcon, X, ChevronLeft, ChevronRight } from 'lucide-react'
import StageViewport from './components/StageViewport'
import StudioSidebar from './components/StudioSidebar'
import InspectorSidebar from './components/InspectorSidebar'
import { StagedItemData, getCatalogItem } from './lib/types'

const SAMPLE_ROOM = 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200&q=80'

function generateId() {
  return Math.random().toString(36).slice(2, 10)
}

function checkWalkwayClearance(items: StagedItemData[]): boolean {
  const major = items.filter(i => ['sofa-3seat', 'coffee-table', 'lounge-chair', 'dining-table', 'platform-bed'].includes(i.catalog_sku))
  for (let i = 0; i < major.length; i++) {
    for (let j = i + 1; j < major.length; j++) {
      const a = major[i]
      const b = major[j]
      const dx = a.position[0] - b.position[0]
      const dz = a.position[2] - b.position[2]
      const dist = Math.sqrt(dx * dx + dz * dz)
      const minDist = (a.width + b.width) / 2 + 0.9
      if (dist < minDist * 0.6) return false
    }
  }
  return true
}

export default function App() {
  const [leftCollapsed, setLeftCollapsed] = useState(false)
  const [rightCollapsed, setRightCollapsed] = useState(false)
  const [items, setItems] = useState<StagedItemData[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [depthMapUrl, setDepthMapUrl] = useState<string | null>(null)
  const [photoOpacity, setPhotoOpacity] = useState(0.55)
  const [perspectivePitch, setPerspectivePitch] = useState(-5)
  const [gridSnap, setGridSnap] = useState(true)
  const [showDepthMap, setShowDepthMap] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [showExport, setShowExport] = useState(false)
  const [sliderPos, setSliderPos] = useState(50)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const selectedItem = items.find(i => i.id === selectedId) || null
  const walkwayClear = checkWalkwayClearance(items)

  const addItem = useCallback((sku: string) => {
    const catalog = getCatalogItem(sku)
    if (!catalog) return
    const newItem: StagedItemData = {
      id: generateId(),
      catalog_sku: sku,
      position: [0, 0, 0],
      rotation_y: 0,
      scale: 1,
      name: catalog.name,
      value: catalog.value,
      width: catalog.width,
      depth: catalog.depth,
    }
    setItems(prev => [...prev, newItem])
    setSelectedId(newItem.id)
  }, [])

  const updateItem = useCallback((id: string, updates: Partial<StagedItemData>) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item))
  }, [])

  const duplicateItem = useCallback((id: string) => {
    const item = items.find(i => i.id === id)
    if (!item) return
    const copy: StagedItemData = {
      ...item,
      id: generateId(),
      position: [item.position[0] + 0.5, item.position[1], item.position[2] + 0.3],
    }
    setItems(prev => [...prev, copy])
    setSelectedId(copy.id)
  }, [items])

  const deleteItem = useCallback((id: string) => {
    setItems(prev => prev.filter(i => i.id !== id))
    if (selectedId === id) setSelectedId(null)
  }, [selectedId])

  const handleGenerate = useCallback(async (prompt: string) => {
    setIsGenerating(true)
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000'
      const res = await fetch(`${apiUrl}/api/stage-room`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_url: photoUrl,
          style_prompt: prompt,
          room_width_m: 5.0,
          room_depth_m: 4.0,
        }),
      })
      if (!res.ok) throw new Error('API error')
      const data = await res.json()
      if (data.depth_map_url) setDepthMapUrl(data.depth_map_url)

      const newItems: StagedItemData[] = (data.layout?.items || []).map((it: any) => {
        const catalog = getCatalogItem(it.catalog_sku)
        return {
          id: generateId(),
          catalog_sku: it.catalog_sku,
          position: [it.position[0], 0, it.position[1]],
          rotation_y: it.rotation_y_deg || 0,
          scale: it.scale || 1,
          material_override: it.material_override,
          name: catalog?.name || it.catalog_sku,
          value: catalog?.value || 0,
          width: catalog?.width || 1,
          depth: catalog?.depth || 1,
        }
      })
      setItems(newItems)
    } catch (err) {
      console.warn('Backend offline, using local heuristic fallback', err)
      const fallbackSkus = ['sofa-3seat', 'coffee-table', 'lounge-chair', 'area-rug', 'floor-lamp', 'plant-fig']
      const positions: [number, number][] = [
        [0, -1.2],
        [0, 0.3],
        [1.8, -0.8],
        [0, -0.4],
        [2.2, -1.4],
        [-2.0, -1.6],
      ]
      const newItems: StagedItemData[] = fallbackSkus.map((sku, i) => {
        const catalog = getCatalogItem(sku)!
        return {
          id: generateId(),
          catalog_sku: sku,
          position: [positions[i][0], 0, positions[i][1]],
          rotation_y: i === 2 ? -25 : 0,
          scale: 1,
          name: catalog.name,
          value: catalog.value,
          width: catalog.width,
          depth: catalog.depth,
        }
      })
      setItems(newItems)
    } finally {
      setIsGenerating(false)
    }
  }, [photoUrl])

  const handleFileUpload = (file: File) => {
    const url = URL.createObjectURL(file)
    setPhotoUrl(url)
    setDepthMapUrl(null)
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && /\.(jpg|jpeg|png|webp)$/i.test(file.name)) {
      handleFileUpload(file)
    }
  }

  const loadSample = () => {
    setPhotoUrl(SAMPLE_ROOM)
    setDepthMapUrl(null)
  }

  const resetScene = () => {
    setItems([])
    setSelectedId(null)
    setPhotoUrl(null)
    setDepthMapUrl(null)
    setShowDepthMap(false)
  }

  const exportPng = () => {
    const canvas = document.querySelector('canvas')
    if (!canvas) return
    const dataUrl = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `spatialstage-export-${Date.now()}.png`
    a.click()
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#FAFAFA] text-[#0F172A]">
      <header className="h-[52px] bg-white border-b border-[#E2E8F0] flex items-center px-3 gap-2 shrink-0 z-20">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-[#0F172A] rounded-md flex items-center justify-center">
            <span className="text-white text-xs font-bold">SS</span>
          </div>
          <span className="font-semibold text-sm tracking-tight hidden sm:inline">SpatialStage AI</span>
        </div>

        <div className="flex items-center gap-1.5 ml-auto sm:ml-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleFileUpload(file)
            }}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-md hover:bg-[#FAFAFA]"
          >
            <Upload size={14} /> <span className="hidden sm:inline">Upload</span>
          </button>
          <button
            onClick={loadSample}
            className="flex items-center gap-1 text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-md hover:bg-[#FAFAFA]"
          >
            <ImageIcon size={14} /> <span className="hidden sm:inline">Sample</span>
          </button>
        </div>

        <div className="flex-1" />

        <div className="hidden lg:flex items-center gap-1">
          <button
            onClick={() => setLeftCollapsed(!leftCollapsed)}
            className="p-1.5 hover:bg-[#F1F5F9] rounded-md"
            title="Toggle AI Studio"
          >
            {leftCollapsed ? <PanelLeft size={16} /> : <ChevronLeft size={16} />}
          </button>
          <button
            onClick={() => setRightCollapsed(!rightCollapsed)}
            className="p-1.5 hover:bg-[#F1F5F9] rounded-md"
            title="Toggle Inspector"
          >
            {rightCollapsed ? <PanelRight size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>

        <button
          onClick={() => setShowExport(true)}
          className="flex items-center gap-1.5 bg-[#0F172A] text-white text-xs px-3 py-1.5 rounded-md hover:bg-[#1E293B] font-medium"
        >
          <Download size={14} /> <span className="hidden sm:inline">Export 4K</span>
        </button>
      </header>

      <div className="flex flex-col lg:flex-row flex-1 overflow-y-auto lg:overflow-hidden">
        <StudioSidebar
          collapsed={leftCollapsed}
          onGenerate={handleGenerate}
          onAddItem={addItem}
          isGenerating={isGenerating}
        />

        <div
          className="flex-1 relative min-h-[55vh] lg:min-h-0"
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
        >
          <StageViewport
            items={items}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onUpdateItem={updateItem}
            photoUrl={photoUrl}
            depthMapUrl={depthMapUrl}
            photoOpacity={photoOpacity}
            perspectivePitch={perspectivePitch}
            gridSnap={gridSnap}
            showDepthMap={showDepthMap}
          />

          <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
            <div className="hud-pill px-3 py-1.5 rounded-full text-xs flex items-center gap-2">
              <span className={walkwayClear ? 'text-emerald-400' : 'text-amber-400'}>●</span>
              Walkway {walkwayClear ? 'Clear (≥0.9m)' : 'Check'}
            </div>
            <button
              onClick={() => setGridSnap(!gridSnap)}
              className={`hud-pill px-3 py-1.5 rounded-full text-xs ${gridSnap ? 'ring-1 ring-[#38BDF8]' : ''}`}
            >
              Snap 0.25m {gridSnap ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10 flex-wrap justify-center max-w-[95%]">
            <button className="hud-pill px-2.5 py-1 rounded-full text-[11px]">Corner</button>
            <button className="hud-pill px-2.5 py-1 rounded-full text-[11px]">Eye-Level</button>
            <button onClick={resetScene} className="hud-pill px-2.5 py-1 rounded-full text-[11px]">Reset</button>
            <button
              onClick={() => setShowDepthMap(!showDepthMap)}
              className={`hud-pill px-2.5 py-1 rounded-full text-[11px] ${showDepthMap ? 'ring-1 ring-[#38BDF8]' : ''}`}
            >
              Depth
            </button>
          </div>
        </div>

        <InspectorSidebar
          collapsed={rightCollapsed}
          selectedItem={selectedItem}
          items={items}
          onUpdateItem={updateItem}
          onDuplicate={duplicateItem}
          onDelete={deleteItem}
          photoUrl={photoUrl}
          photoOpacity={photoOpacity}
          perspectivePitch={perspectivePitch}
          onPhotoOpacityChange={setPhotoOpacity}
          onPerspectivePitchChange={setPerspectivePitch}
          walkwayClear={walkwayClear}
        />
      </div>

      {showExport && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setShowExport(false)}>
          <div className="bg-white rounded-xl w-[800px] max-w-[90vw] max-h-[85vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#E2E8F0]">
              <h3 className="font-semibold">Export 4K — Before / After</h3>
              <button onClick={() => setShowExport(false)} className="p-1 hover:bg-[#F1F5F9] rounded">
                <X size={18} />
              </button>
            </div>
            <div className="p-5">
              <div className="relative h-[420px] bg-[#0B0F19] rounded-lg overflow-hidden">
                <div className="absolute inset-0 flex items-center justify-center text-white/40 text-sm">
                  {photoUrl ? (
                    <img src={photoUrl} alt="Before" className="w-full h-full object-cover opacity-70" />
                  ) : (
                    'Original Empty Room'
                  )}
                </div>
                <div
                  className="absolute inset-0 bg-[#0B0F19] overflow-hidden"
                  style={{ width: `${sliderPos}%` }}
                >
                  <div className="absolute inset-0 flex items-center justify-center text-[#38BDF8] text-sm">
                    Staged Scene (capture from viewport)
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sliderPos}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  className="absolute bottom-4 left-1/2 -translate-x-1/2 w-2/3 accent-[#38BDF8]"
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white/80 pointer-events-none"
                  style={{ left: `${sliderPos}%` }}
                />
              </div>
              <div className="flex justify-end gap-3 mt-4">
                <button
                  onClick={() => setShowExport(false)}
                  className="px-4 py-2 text-sm border border-[#E2E8F0] rounded-md"
                >
                  Cancel
                </button>
                <button
                  onClick={exportPng}
                  className="px-4 py-2 text-sm bg-[#0F172A] text-white rounded-md hover:bg-[#1E293B]"
                >
                  Download PNG
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
