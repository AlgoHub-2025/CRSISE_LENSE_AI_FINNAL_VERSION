import asyncio
import os
from google import genai
from google.genai import types

async def test_model(model_name):
    api_key = os.getenv("GEMINI_API_KEY", "your_gemini_api_key_here")
    client = genai.Client(api_key=api_key)
    
    CONFIG = types.LiveConnectConfig(
        response_modalities=["AUDIO"],
        media_resolution="MEDIA_RESOLUTION_MEDIUM",
    )
    print(f"\\nTesting {model_name}...")
    try:
        async with client.aio.live.connect(model=model_name, config=CONFIG) as session:
            await session.send(input="Hello", end_of_turn=True)
            async for response in session.receive():
                print(f"SUCCESS with {model_name}: Got response!")
                return True
    except Exception as e:
        print(f"FAILED {model_name}: {type(e).__name__}: {e}")
        return False

async def main():
    models = [
        "models/gemini-2.5-flash-native-audio-latest",
        "gemini-2.5-flash-native-audio-latest"
    ]
    for m in models:
        await test_model(m)

if __name__ == "__main__":
    asyncio.run(main())
