import sys
sys.path.append("e:/Ai-Civic innovation Hackathone/Crises_lens")
from utils import gemini_relief_agent

print("Testing Gemini...")
try:
    response = gemini_relief_agent.chat_with_assistant("Are you working now?", [])
    print("SUCCESS:")
    print(response)
except Exception as e:
    print(f"FAILED: {e}")
