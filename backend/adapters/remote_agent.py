import uvicorn
from fastapi import FastAPI, HTTPException
import sys

# Try to import pywin32, but don't crash if not on Windows/Lab PC
try:
    import win32com.client
    HAS_COM = True
except ImportError:
    HAS_COM = False

app = FastAPI(title="Sentinel Remote Agent")

class CanoeController:
    def __init__(self):
        self.app = None
        self.measurement = None

    def connect(self):
        if not HAS_COM:
            print("WARNING: pywin32 not found. Running in Mock Mode.")
            return
        try:
            self.app = win32com.client.Dispatch("CANoe.Application")
            self.measurement = self.app.Measurement
            print("Connected to CANoe.")
        except Exception as e:
            print(f"Failed to connect to CANoe: {e}")

    def load_config(self, cfg_path: str):
        if self.app:
            self.app.Open(cfg_path)

    def start_measurement(self):
        if self.measurement and not self.measurement.Running:
            self.measurement.Start()

    def stop_measurement(self):
        if self.measurement and self.measurement.Running:
            self.measurement.Stop()

    def get_variable(self, namespace, name):
        if self.app:
            return self.app.System.Namespaces(namespace).Variables(name).Value
        return 0

    def set_variable(self, namespace, name, value):
        if self.app:
            self.app.System.Namespaces(namespace).Variables(name).Value = value

canoe = CanoeController()

@app.on_event("startup")
def startup():
    canoe.connect()

@app.get("/health")
def health():
    return {"status": "online", "canoe_connected": canoe.app is not None}

@app.post("/control/load")
def load_config(path: str):
    """Load a specific CANoe configuration file."""
    try:
        canoe.load_config(path)
        return {"status": "loaded", "path": path}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/control/start")
def start():
    """Start the simulation."""
    try:
        canoe.start_measurement()
        return {"status": "started"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/control/stop")
def stop():
    """Stop the simulation."""
    try:
        canoe.stop_measurement()
        return {"status": "stopped"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/control/inject")
def inject_signal(namespace: str, variable: str, value: int):
    """Inject a value into a System Variable."""
    try:
        canoe.set_variable(namespace, variable, value)
        return {"status": "injected", "variable": f"{namespace}::{variable}", "value": value}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    # Run on 0.0.0.0 to be accessible from the network
    uvicorn.run(app, host="0.0.0.0", port=8081)
