import re

with open("e:/Ai-Civic innovation Hackathone/Crises_lens/api_server.py", "r", encoding="utf-8") as f:
    content = f.read()

# Make sure uuid and random are imported
if "import uuid" not in content:
    content = content.replace("import base64", "import base64\nimport uuid\nimport random")

# Replace get_incidents_live and submit_civilian_report
new_code = """
@app.get("/api/incidents-live")
def get_incidents_live():
    # Filter historical data for Flood and Earthquake
    # and generate random coordinates in Pakistan for them
    historical_map_data = []
    
    flood_eq_data = [d for d in historical_data if "flood" in d.get("text", "").lower() or "earthquake" in d.get("text", "").lower() or "quake" in d.get("text", "").lower()]
    
    # Pick 100 random samples so we don't overload the browser map
    samples = random.sample(flood_eq_data, min(100, len(flood_eq_data)))
    
    for item in samples:
        is_flood = "flood" in item.get("text", "").lower()
        historical_map_data.append({
            "id": str(uuid.uuid4()),
            "lat": random.uniform(24.5, 36.0),
            "lng": random.uniform(61.0, 75.0),
            "disaster_type": "Flood" if is_flood else "Earthquake",
            "severity": "Medium" if is_flood else "High",
            "description": item.get("text", ""),
            "status": "Resolved", # Past 100 years data is considered resolved
            "source": "Historical"
        })

    # Return active civilian reports + historical data
    active_reports = [r for r in civilian_reports if r.get("status") != "Resolved"]
    return {
        "incidents": active_reports + historical_map_data
    }

class CivilianReport(BaseModel):
    latitude: float
    longitude: float
    disaster_type: str
    severity: str
    description: str

@app.post("/api/civilian-report")
def submit_civilian_report(report: CivilianReport):
    civilian_reports.append({
        "id": str(uuid.uuid4()),
        "lat": report.latitude,
        "lng": report.longitude,
        "disaster_type": report.disaster_type,
        "severity": report.severity,
        "description": report.description,
        "status": "Pending",
        "source": "Civilian",
        "confidence": 1.0
    })
    return {"status": "success"}

@app.post("/api/resolve-incident/{incident_id}")
def resolve_incident(incident_id: str):
    found = False
    for r in civilian_reports:
        if r.get("id") == incident_id:
            r["status"] = "Resolved"
            found = True
            break
    if found:
        return {"status": "success", "message": "Incident marked as safe"}
    else:
        raise HTTPException(status_code=404, detail="Incident not found")
"""

# We must replace the old get_incidents_live block
# Find the start of @app.get("/api/incidents-live")
# and the end right before @app.post("/api/test-smtp")
start_idx = content.find('@app.get("/api/incidents-live")')
end_idx = content.find('@app.post("/api/test-smtp")')

if start_idx != -1 and end_idx != -1:
    content = content[:start_idx] + new_code + "\n" + content[end_idx:]

with open("e:/Ai-Civic innovation Hackathone/Crises_lens/api_server.py", "w", encoding="utf-8") as f:
    f.write(content)

print("Patch applied to api_server.py")
