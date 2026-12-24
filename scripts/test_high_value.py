#!/usr/bin/env python3
import json
import re
import time
import urllib.request

API = "http://localhost:4000"
AGENT = "http://localhost:4200"

def post(url, payload, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode(),
        headers=headers,
        method="POST"
    )
    with urllib.request.urlopen(req, timeout=90) as response:
        return response.read()

def parse_response(raw):
    events = []

    for block in raw.decode("utf-8", errors="replace").split("\n\n"):
        event = re.search(r"^event:\s*(.+)$", block, re.M)
        data = re.search(r"^data:\s*(.+)$", block, re.M)

        if event and data:
            try:
                events.append((event.group(1).strip(), json.loads(data.group(1))))
            except json.JSONDecodeError:
                pass

    assistant = "".join(
        str(value.get("text", ""))
        for event, value in events
        if event == "delta"
    )

    tools = [
        value.get("name", "")
        for event, value in events
        if event == "tool_start"
    ]

    return assistant, tools

def chat(token, messages):
    started = time.perf_counter()
    raw = post(
        f"{AGENT}/api/chat",
        {"messages": messages},
        token
    )
    elapsed = time.perf_counter() - started
    assistant, tools = parse_response(raw)
    return assistant, tools, elapsed

def main():
    profile = {
        "diet": "veg",
        "allergens": [],
        "city": "Hyderabad",
        "budget": 3000,
        "address_line": "Banjara Hills, Hyderabad, Telangana"
    }

    print("Creating isolated evaluation user...")
    token = json.loads(
        post(f"{API}/api/eval/token", profile)
    )["token"]

    first_message = (
        "Order 10 Paneer Biryani (Special) from Royal Corner 4 "
        "for the office."
    )

    print("\n========== TURN 1: FIND DISH ==========")
    first, tools1, time1 = chat(
        token,
        [{"role": "user", "content": first_message}]
    )
    print(first)
    print("Tools:", tools1)

    print("\n========== TURN 2: SELECT D0087 ==========")
    second_message = (
        "Choose D0087, the ₹228 Paneer Biryani (Special). "
        "Add 10 portions to my cart and show me the order preview."
    )

    second, tools2, time2 = chat(
        token,
        [
            {"role": "user", "content": first_message},
            {"role": "assistant", "content": first},
            {"role": "user", "content": second_message}
        ]
    )

    print(second)
    print("Tools:", tools2)

    print("\n========== SUMMARY ==========")
    print("Total tool calls:", len(tools1) + len(tools2))
    print(f"Total latency: {time1 + time2:.2f} seconds")
    print("Expected subtotal: ₹2,280")
    print("Order placement must wait for explicit confirmation.")

if __name__ == "__main__":
    main()
