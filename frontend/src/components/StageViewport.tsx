import { Canvas } from '@react-three/fiber'
import { OrbitControls, Grid } from '@react-three/drei'
import { Suspense, useRef, useMemo, useEffect } from 'react'
import * as THREE from 'three'
import { StagedItemData, getCatalogItem } from '../lib/types'

interface StageViewportProps {
  items: StagedItemData[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onUpdateItem: (id: string, updates: Partial<StagedItemData>) => void
  photoUrl: string | null
  depthMapUrl: string | null
  photoOpacity: number
  perspectivePitch: number
  gridSnap: boolean
  showDepthMap: boolean
}

function ProceduralFurniture({
  item,
  selected,
  onSelect,
}: {
  item: StagedItemData
  selected: boolean
  onSelect: (id: string) => void
}) {
  const groupRef = useRef<THREE.Group>(null)
  const catalog = getCatalogItem(item.catalog_sku)
  const color = item.material_override || catalog?.color || '#CCCCCC'

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y = (item.rotation_y * Math.PI) / 180
    }
  }, [item.rotation_y])

  const content = useMemo(() => {
    switch (item.catalog_sku) {
      case 'sofa-3seat':
        return (
          <group>
            <mesh position={[0, 0.35, 0]} castShadow>
              <boxGeometry args={[2.2, 0.5, 0.9]} />
              <meshStandardMaterial color={color} />
            </mesh>
            <mesh position={[0, 0.7, -0.25]} castShadow>
              <boxGeometry args={[2.2, 0.5, 0.2]} />
              <meshStandardMaterial color={color} />
            </mesh>
          </group>
        )
      case 'coffee-table':
        return (
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[1.2, 0.06, 0.6]} />
            <meshStandardMaterial color="#8B5A2B" />
          </mesh>
        )
      case 'lounge-chair':
        return (
          <group>
            <mesh position={[0, 0.3, 0]} castShadow>
              <boxGeometry args={[0.8, 0.4, 0.8]} />
              <meshStandardMaterial color={color} />
            </mesh>
            <mesh position={[0, 0.6, -0.2]} castShadow>
              <boxGeometry args={[0.8, 0.45, 0.15]} />
              <meshStandardMaterial color={color} />
            </mesh>
          </group>
        )
      case 'area-rug':
        return (
          <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.0, 1.5]} />
            <meshStandardMaterial color={color} side={THREE.DoubleSide} />
          </mesh>
        )
      case 'floor-lamp':
        return (
          <group>
            <mesh position={[0, 0.9, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 1.8]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0.7, 1.7, 0]}>
              <sphereGeometry args={[0.1, 16, 16]} />
              <meshStandardMaterial color="#FFFBEB" emissive="#FFE4B5" emissiveIntensity={0.4} />
            </mesh>
          </group>
        )
      case 'plant-fig':
        return (
          <group>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.07, 0.09, 0.9]} />
              <meshStandardMaterial color="#8B4513" />
            </mesh>
            <mesh position={[0, 1.05, 0]}>
              <sphereGeometry args={[0.32, 16, 16]} />
              <meshStandardMaterial color="#22C55E" />
            </mesh>
          </group>
        )
      case 'dining-table':
        return (
          <mesh position={[0, 0.75, 0]} castShadow>
            <boxGeometry args={[1.8, 0.05, 0.9]} />
            <meshStandardMaterial color="#A78BFA" />
          </mesh>
        )
      case 'platform-bed':
        return (
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[2.0, 0.35, 1.6]} />
            <meshStandardMaterial color={color} />
          </mesh>
        )
      default:
        return (
          <mesh castShadow>
            <boxGeometry args={[1, 0.6, 1]} />
            <meshStandardMaterial color={color} />
          </mesh>
        )
    }
  }, [item.catalog_sku, color])

  return (
    <group
      ref={groupRef}
      position={item.position}
      scale={item.scale}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(item.id)
      }}
    >
      {content}
      {selected && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.max(item.width, item.depth) * 0.55, Math.max(item.width, item.depth) * 0.58, 40]} />
          <meshBasicMaterial color="#38BDF8" side={THREE.DoubleSide} transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  )
}

function PhotoPlane({ url, opacity, pitch }: { url: string; opacity: number; pitch: number }) {
  const texture = useMemo(() => new THREE.TextureLoader().load(url), [url])

  return (
    <mesh position={[0, 1.6, -3.2]} rotation={[(pitch * Math.PI) / 180, 0, 0]}>
      <planeGeometry args={[7, 4.5]} />
      <meshStandardMaterial map={texture} transparent opacity={opacity} side={THREE.DoubleSide} />
    </mesh>
  )
}

function RoomShell() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 10]} />
        <meshStandardMaterial color="#1E293B" />
      </mesh>
      <mesh position={[0, 1.5, -4.5]} receiveShadow>
        <planeGeometry args={[12, 3]} />
        <meshStandardMaterial color="#0F172A" side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

function SceneContent(props: StageViewportProps) {
  const { items, selectedId, onSelect, photoUrl, depthMapUrl, photoOpacity, perspectivePitch, showDepthMap } = props

  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 10, 4]} intensity={1.1} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <directionalLight position={[-4, 6, -2]} intensity={0.35} color="#FFE4C4" />

      <Grid
        args={[12, 12]}
        cellSize={0.25}
        cellThickness={0.6}
        cellColor="#334155"
        sectionSize={1}
        sectionThickness={1.2}
        sectionColor="#1E293B"
        fadeDistance={14}
        infiniteGrid
      />

      <RoomShell />

      {photoUrl && (
        <PhotoPlane
          url={showDepthMap && depthMapUrl ? depthMapUrl : photoUrl}
          opacity={photoOpacity}
          pitch={perspectivePitch}
        />
      )}

      {items.map((item) => (
        <ProceduralFurniture
          key={item.id}
          item={item}
          selected={item.id === selectedId}
          onSelect={onSelect}
        />
      ))}

      <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.05} minDistance={1.5} maxDistance={18} />
    </>
  )
}

export default function StageViewport(props: StageViewportProps) {
  return (
    <div className="w-full h-full bg-[#0B0F19]">
      <Canvas
        shadows
        camera={{ position: [5, 3.2, 7], fov: 48 }}
        onPointerMissed={() => props.onSelect(null)}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <Suspense fallback={null}>
          <SceneContent {...props} />
        </Suspense>
      </Canvas>
    </div>
  )
}
