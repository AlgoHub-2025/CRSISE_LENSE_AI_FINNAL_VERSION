import asyncio
import websockets

async def test_ws():
    uri = "ws://127.0.0.1:8000/api/ws/gemini-live"
    try:
        async with websockets.connect(uri) as websocket:
            print("Connected to backend!")
            msg = await websocket.recv()
            print(f"Received: {msg}")
    except Exception as e:
        print(f"Failed to connect: {e}")

if __name__ == "__main__":
    asyncio.run(test_ws())
