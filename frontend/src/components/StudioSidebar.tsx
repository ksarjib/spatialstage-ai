import { useState, type ReactNode } from 'react'
import { Sparkles, Sofa, Armchair, Lamp, Leaf, Bed, Table, Square } from 'lucide-react'
import { FURNITURE_CATALOG } from '../lib/types'

interface StudioSidebarProps {
  collapsed: boolean
  onGenerate: (prompt: string) => void
  onAddItem: (sku: string) => void
  isGenerating: boolean
}

const STYLE_PRESETS = [
  'Modern Scandinavian',
  'Warm Mid-Century',
  'Minimalist Luxury',
  'Coastal Airy',
]

const ICONS: Record<string, ReactNode> = {
  'sofa-3seat': <Sofa size={18} />,
  'coffee-table': <Table size={18} />,
  'lounge-chair': <Armchair size={18} />,
  'area-rug': <Square size={18} />,
  'floor-lamp': <Lamp size={18} />,
  'plant-fig': <Leaf size={18} />,
  'dining-table': <Table size={18} />,
  'platform-bed': <Bed size={18} />,
}

export default function StudioSidebar({ collapsed, onGenerate, onAddItem, isGenerating }: StudioSidebarProps) {
  const [prompt, setPrompt] = useState('Stage as a modern Scandinavian living room with natural wood and soft textiles')

  if (collapsed) return null

  return (
    <aside className="w-full lg:w-[240px] bg-white border-b lg:border-b-0 lg:border-r border-[#E2E8F0] flex flex-col shrink-0 lg:h-full overflow-hidden">
      <div className="p-4 border-b border-[#E2E8F0]">
        <h2 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
          <Sparkles size={16} className="text-[#38BDF8]" />
          AI Staging Studio
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        <div>
          <label className="text-xs font-medium text-[#0F172A] block mb-2">Natural Language Prompt</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full h-24 text-xs p-2 border border-[#E2E8F0] rounded-md resize-none focus:outline-none focus:ring-1 focus:ring-[#38BDF8]"
            placeholder="Stage as a modern Scandinavian living room..."
          />
          <button
            onClick={() => onGenerate(prompt)}
            disabled={isGenerating}
            className="mt-2 w-full bg-[#0F172A] text-white text-xs py-2 rounded-md hover:bg-[#1E293B] disabled:opacity-50 transition-colors"
          >
            {isGenerating ? 'Generating...' : 'Generate Staging'}
          </button>
        </div>

        <div>
          <label className="text-xs font-medium text-[#0F172A] block mb-2">Style Presets</label>
          <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
            {STYLE_PRESETS.map((style) => (
              <button
                key={style}
                onClick={() => {
                  setPrompt(`Stage as a ${style.toLowerCase()} room`)
                  onGenerate(`Stage as a ${style.toLowerCase()} room`)
                }}
                className="text-left text-xs px-2.5 py-1.5 bg-[#FAFAFA] hover:bg-[#F1F5F9] border border-[#E2E8F0] rounded-md transition-colors"
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-[#0F172A] block mb-2">Furniture Catalog</label>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-1">
            {FURNITURE_CATALOG.map((item) => (
              <button
                key={item.sku}
                onClick={() => onAddItem(item.sku)}
                className="flex flex-col lg:flex-row items-start lg:items-center gap-1 lg:gap-2 text-left text-xs p-2 hover:bg-[#FAFAFA] border border-[#E2E8F0] rounded-md transition-colors group"
              >
                <span className="text-[#64748B] group-hover:text-[#0F172A]">{ICONS[item.sku]}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-[#0F172A] truncate">{item.name}</div>
                  <div className="text-[10px] text-[#64748B]">
                    {item.width}m × {item.depth}m · ${item.value}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  )
}
