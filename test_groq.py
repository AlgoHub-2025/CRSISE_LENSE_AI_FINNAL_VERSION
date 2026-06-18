import os
from groq import Groq

api_key = os.getenv("GROQ_API_KEY", "your_groq_api_key_here")
try:
    client = Groq(api_key=api_key)
    chat_completion = client.chat.completions.create(
        messages=[
            {
                "role": "user",
                "content": "Say 'hello world'",
            }
        ],
        model="llama3-70b-8192",
    )
    print("SUCCESS:")
    print(chat_completion.choices[0].message.content)
except Exception as e:
    print(f"FAILED: {e}")
