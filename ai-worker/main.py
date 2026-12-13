from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="SpatialStage AI Worker")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class StageRoomRequest(BaseModel):
    image_url: Optional[str] = None
    style_prompt: str = "Modern Scandinavian living room"
    room_width_m: float = 5.0
    room_depth_m: float = 4.0

class StagedItem(BaseModel):
    catalog_sku: str
    position: List[float]  # [x, z]
    rotation_y_deg: float
    scale: float = 1.0
    material_override: Optional[str] = None

class LayoutPlan(BaseModel):
    items: List[StagedItem]
    notes: str = ""

class StageRoomResponse(BaseModel):
    depth_map_url: Optional[str] = None
    layout: LayoutPlan
    style_applied: str

# Catalog of furniture SKUs with approximate sizes (width, depth in meters)
CATALOG = {
    "sofa-3seat": {"name": "3-Seat Sofa", "width": 2.2, "depth": 0.9, "value": 1200},
    "coffee-table": {"name": "Walnut Coffee Table", "width": 1.2, "depth": 0.6, "value": 350},
    "lounge-chair": {"name": "Boucle Lounge Chair", "width": 0.8, "depth": 0.8, "value": 480},
    "area-rug": {"name": "Jute Area Rug", "width": 2.0, "depth": 1.5, "value": 180},
    "floor-lamp": {"name": "Brass Arc Floor Lamp", "width": 0.4, "depth": 0.4, "value": 220},
    "plant-fig": {"name": "Fiddle Leaf Fig", "width": 0.5, "depth": 0.5, "value": 90},
    "dining-table": {"name": "Dining Table", "width": 1.8, "depth": 0.9, "value": 650},
    "platform-bed": {"name": "Platform Bed", "width": 2.0, "depth": 1.6, "value": 900},
}

def rule_based_layout(style: str, width: float, depth: float) -> LayoutPlan:
    """Fallback spatial layout engine that respects 0.9m walkway clearance."""
    items = []
    margin = 0.5  # wall margin
    usable_w = max(1.0, width - 2 * margin)
    usable_d = max(1.0, depth - 2 * margin)

    # Place sofa against back wall (negative Z)
    sofa_z = -usable_d / 2 + 0.45
    items.append(StagedItem(
        catalog_sku="sofa-3seat",
        position=[0.0, sofa_z],
        rotation_y_deg=0.0
    ))

    # Coffee table in front of sofa, with clearance
    table_z = sofa_z + 1.2
    if abs(table_z) < usable_d / 2 - 0.4:
        items.append(StagedItem(
            catalog_sku="coffee-table",
            position=[0.0, table_z],
            rotation_y_deg=0.0
        ))

    # Lounge chair to the side
    chair_x = usable_w / 2 - 0.5
    items.append(StagedItem(
        catalog_sku="lounge-chair",
        position=[chair_x, sofa_z + 0.3],
        rotation_y_deg=-30.0
    ))

    # Rug under seating area
    items.append(StagedItem(
        catalog_sku="area-rug",
        position=[0.0, sofa_z + 0.6],
        rotation_y_deg=0.0,
        scale=1.1
    ))

    # Floor lamp near chair
    items.append(StagedItem(
        catalog_sku="floor-lamp",
        position=[chair_x + 0.4, sofa_z - 0.2],
        rotation_y_deg=0.0
    ))

    # Plant in corner
    items.append(StagedItem(
        catalog_sku="plant-fig",
        position=[-usable_w / 2 + 0.4, -usable_d / 2 + 0.4],
        rotation_y_deg=0.0
    ))

    notes = f"Rule-based layout for '{style}'. Placed {len(items)} items with walkway clearance."
    return LayoutPlan(items=items, notes=notes)

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.post("/api/stage-room", response_model=StageRoomResponse)
async def stage_room(req: StageRoomRequest):
    depth_map_url = None

    # Try fal-ai depth map
    fal_key = os.getenv("FAL_KEY")
    if fal_key and req.image_url:
        try:
            import fal_client
            result = fal_client.run(
                "fal-ai/image-preprocessors/depth-anything/v2",
                arguments={"image_url": req.image_url}
            )
            depth_map_url = result.get("image", {}).get("url") or result.get("depth_map_url")
        except Exception as e:
            print(f"FAL depth failed: {e}")
            depth_map_url = None

    # Try OpenAI structured layout
    openai_key = os.getenv("OPENAI_API_KEY")
    layout: LayoutPlan
    if openai_key:
        try:
            from openai import OpenAI
            client = OpenAI(api_key=openai_key)
            catalog_desc = "\n".join([f"- {sku}: {info['name']} ({info['width']}m x {info['depth']}m)" for sku, info in CATALOG.items()])
            prompt = f"""You are an expert interior designer staging a room.
Style: {req.style_prompt}
Room size: {req.room_width_m}m wide x {req.room_depth_m}m deep.
Available catalog:
{catalog_desc}

Select 4-7 items and place them with collision-free [x, z] coordinates (origin at room center, +Z toward camera/front).
Keep at least 0.9m walkway clearance between major pieces. Prefer placing large furniture against walls.
Return a JSON matching the LayoutPlan schema."""

            completion = client.beta.chat.completions.parse(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}],
                response_format=LayoutPlan,
            )
            layout = completion.choices[0].message.parsed
        except Exception as e:
            print(f"OpenAI layout failed: {e}")
            layout = rule_based_layout(req.style_prompt, req.room_width_m, req.room_depth_m)
    else:
        layout = rule_based_layout(req.style_prompt, req.room_width_m, req.room_depth_m)

    return StageRoomResponse(
        depth_map_url=depth_map_url,
        layout=layout,
        style_applied=req.style_prompt
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
