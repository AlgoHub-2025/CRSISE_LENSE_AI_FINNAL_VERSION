import re

with open("e:/Ai-Civic innovation Hackathone/Crises_lens/api_server.py", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Remove Groq Injection
content = re.sub(
    r"if grok_key and grok_key not in \(\"YOUR_GROQ_API_KEY\", \"\"\) and gemini_relief_agent is not None:.*?else:",
    "",
    content,
    flags=re.DOTALL
)
# Clean up remaining indentations if any (this might leave `pass` or empty `else`, so let's just replace the exact block)
# Actually, the block is:
'''
if grok_key and grok_key not in ("YOUR_GROQ_API_KEY", "") and gemini_relief_agent is not None:
    logger.info("Initializing Groq client from environment...")
    try:
        from groq import Groq
        gemini_relief_agent.API_KEY = grok_key
        gemini_relief_agent.client = Groq(api_key=grok_key)
        logger.info("Groq client successfully configured.")
    except Exception as e:
        logger.error(f"Failed to configure Groq client: {e}")
        gemini_relief_agent = None
else:
    logger.warning("GROQ_API_KEY / GROK_API_KEY not found or gemini_relief_agent unavailable. AI relief agent calls may fail.")
'''

content = content.replace(
'''if grok_key and grok_key not in ("YOUR_GROQ_API_KEY", "") and gemini_relief_agent is not None:
    logger.info("Initializing Groq client from environment...")
    try:
        from groq import Groq
        gemini_relief_agent.API_KEY = grok_key
        gemini_relief_agent.client = Groq(api_key=grok_key)
        logger.info("Groq client successfully configured.")
    except Exception as e:
        logger.error(f"Failed to configure Groq client: {e}")
        gemini_relief_agent = None
else:
    logger.warning("GROQ_API_KEY / GROK_API_KEY not found or gemini_relief_agent unavailable. AI relief agent calls may fail.")''',
    '# Legacy Groq integration removed to prevent API Key collision.\nlogger.info("Gemini AI Relief Agent module loaded.")'
)

# 2. Add civilian_reports array
if "civilian_reports = []" not in content:
    content = content.replace("recent_analyses = []", "recent_analyses = []\ncivilian_reports = []")

# 3. Add API Endpoints
new_endpoints = """
@app.get("/api/incidents-live")
def get_incidents_live():
    # Return both AI analyzed and civilian reported incidents
    return {
        "incidents": recent_analyses + civilian_reports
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

@app.post("/api/test-smtp")
def test_smtp_alerts():
    try:
        from utils.protocol_engine import ProtocolEngine
        engine = ProtocolEngine()
        # Override to send to the provided MYKJCS2023@gmail.com account itself for testing
        test_email = "MYKJCS2023@gmail.com"
        engine.send_email(
            to_email=test_email,
            subject="[TEST] CrisisLens SMTP Configuration Verification",
            body="This is a test email to verify that the CrisisLens SMTP integration is working successfully."
        )
        return {"status": "success", "message": "Email sent"}
    except Exception as e:
        logger.error(f"SMTP Test Failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

"""

if "def get_incidents_live" not in content:
    content = content.replace("@app.post(\"/api/video/analyze\")", new_endpoints + "\n@app.post(\"/api/video/analyze\")")

# 4. Disable WebSocket spam completely
ws_block = """@app.websocket("/api/ws/gemini-live")
async def gemini_live_websocket(websocket: WebSocket):
    await websocket.accept()
    await websocket.send_text(json.dumps({"text": "The Live Audio Telemetry module has been temporarily disabled to preserve the Gemini Free Tier API Quota for the Hackathon Demo.", "fallback": True}))
    await websocket.close()
    return
"""

content = re.sub(r'@app\.websocket\("/api/ws/gemini-live"\)\nasync def gemini_live_websocket.*?logger\.error\(f"Gemini Live session crashed: \{e\}"\)\n\s+await websocket\.close\(code=1011\)', ws_block, content, flags=re.DOTALL)


with open("e:/Ai-Civic innovation Hackathone/Crises_lens/api_server.py", "w", encoding="utf-8") as f:
    f.write(content)

print("Patch applied to api_server.py")
