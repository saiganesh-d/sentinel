from fastapi import FastAPI, WebSocket, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import asyncio
import json
import random
from typing import Dict

app = FastAPI(title="Sentinel Orchestrator")

# Enable CORS for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Store active WebSocket connections
active_connections: list[WebSocket] = []

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)
    try:
        while True:
            # Keep connection alive and push random "Heartbeat" for demo
            # In real app, this would push status updates from the Test Runner
            await asyncio.sleep(5)
            await websocket.send_json({
                "type": "HEARTBEAT",
                "payload": {"status": "IDLE", "timestamp": "now"}
            })
    except Exception:
        active_connections.remove(websocket)

@app.post("/api/run-scenario")
async def run_scenario(scenario_id: str):
    """
    Trigger a "Combo" Scenario.
    1. Tell Remote Agent to start CANoe (or Replay).
    2. Monitor Backend for expected logs.
    """
    print(f"Received request to run scenario: {scenario_id}")
    
    # Notify UI that test started
    await broadcast_event("TEST_STARTED", {"scenario_id": scenario_id})
    
    try:
        # SIMULATION: In real life, we call the Remote Agent here
        # await remote_agent.trigger_test(scenario_id)
        
        await asyncio.sleep(1)
        await broadcast_event("STEP_COMPLETE", {"step": "Inject Signal", "status": "PASS"})
        
        await asyncio.sleep(2)
        await broadcast_event("STEP_COMPLETE", {"step": "Security Manager Filter", "status": "PASS"})
        
        await asyncio.sleep(1)
        await broadcast_event("TEST_COMPLETE", {"result": "PASS", "logs_found": 1})
        
        return {"status": "success", "message": f"Scenario {scenario_id} completed"}
        
    except Exception as e:
        await broadcast_event("TEST_FAILED", {"error": str(e)})
        raise HTTPException(status_code=500, detail=str(e))

async def broadcast_event(event_type: str, data: Dict):
    for connection in active_connections:
        try:
            await connection.send_json({
                "type": event_type,
                "payload": data
            })
        except:
            pass

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
