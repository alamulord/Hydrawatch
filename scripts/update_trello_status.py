import urllib.request
import urllib.parse
import json
import os
import sys

# Force UTF-8 stdout encoding for Windows console compatibility
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

# Load environment variables manually from root .env if it exists
def load_env():
    env_path = os.path.join(os.path.dirname(__file__), "..", ".env")
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#"):
                    parts = line.split("=", 1)
                    if len(parts) == 2:
                        key = parts[0].strip().strip('"').strip("'")
                        val = parts[1].strip().strip('"').strip("'")
                        os.environ[key] = val

load_env()

API_KEY = os.getenv("TRELLO_API_KEY")
TOKEN = os.getenv("TRELLO_TOKEN")
BOARD_ID = os.getenv("TRELLO_BOARD_ID")

if not API_KEY or not TOKEN or not BOARD_ID:
    print("Error: Trello credentials not found. Please set TRELLO_API_KEY, TRELLO_TOKEN, and TRELLO_BOARD_ID in your environment or .env file.")
    sys.exit(1)

BASE_URL = "https://api.trello.com/1"

# All tasks that are completed in the codebase
COMPLETED_CARDS = [
    # Foundation
    "Review Prototype & Validate Requirements",
    "Define MVP Scope & Success Criteria",
    "Create GitHub Repository & CI Pipeline Setup",
    "Setup Board & Agile Workspace",
    "Software Architecture & Data Flow Design",
    "Database ER Diagram & Schema Design",
    "JSON Communication Protocol Specification",
    "Functional Requirements Specification",
    "Non-Functional Requirements & Security",
    "Hardware Integration & Pinout Map",
    "Project Architecture & Specs",
    "Git Flow & Development Standards",
    "Hackathon Prototype & Initial Concept Validation",
    
    # Backlog APIs & Simulators
    "Device Registration API",
    "Sensor Data Ingestion API",
    "Calibration & Diagnostics API",
    "ESP32 Telemetry Simulator",
    "Orange Pi Supervisor Simulator",
    "Raspberry Pi Gateway Simulator & Offline Buffer Test",
    
    # Sprint Backlog & In Progress
    "Initialize FastAPI Project Structure",
    "PostgreSQL Schema & Alembic Migrations",
    "Design ERD & Alembic Migrations",
    "JWT Authentication & RBAC Middleware",
    "Implement JWT Authentication",
    "Define Embedded JSON Protocol",
    "Docker & Docker Compose Environment",
    "Build AI Anomaly Detection Pipeline",
    "Next.js Live Dashboard & Sensor Cards",
    "Pytest Backend & Integration Test Suite",
    "Pytest Backend & API Test Suite"
]

def get_lists():
    url = f"{BASE_URL}/boards/{BOARD_ID}/lists?key={API_KEY}&token={TOKEN}"
    try:
        res = urllib.request.urlopen(url)
        return json.loads(res.read().decode('utf-8'))
    except Exception as e:
        print(f"Error fetching lists: {e}")
        return []

def get_cards():
    url = f"{BASE_URL}/boards/{BOARD_ID}/cards?key={API_KEY}&token={TOKEN}"
    try:
        res = urllib.request.urlopen(url)
        return json.loads(res.read().decode('utf-8'))
    except Exception as e:
        print(f"Error fetching cards: {e}")
        return []

def move_card(card_id, list_id):
    url = f"{BASE_URL}/cards/{card_id}?key={API_KEY}&token={TOKEN}"
    data = urllib.parse.urlencode({'idList': list_id}).encode('utf-8')
    req = urllib.request.Request(url, data=data, method="PUT")
    try:
        urllib.request.urlopen(req)
        return True
    except Exception as e:
        print(f"Error moving card {card_id}: {e}")
        return False

def main():
    print("Connecting to Trello...")
    lists = get_lists()
    if not lists:
        print("No lists found.")
        return
        
    list_map = {l['name']: l['id'] for l in lists}
    done_list_id = list_map.get("✅ Done")
    if not done_list_id:
        print("Could not find list '✅ Done'")
        return
        
    print(f"Target '✅ Done' list ID: {done_list_id}")
    
    cards = get_cards()
    print(f"Found {len(cards)} total cards on board.")
    
    moved_count = 0
    for card in cards:
        card_name = card['name'].strip()
        card_id = card['id']
        current_list_id = card['idList']
        
        # If card is in COMPLETED_CARDS and not already in 'Done' list
        if card_name in COMPLETED_CARDS:
            if current_list_id != done_list_id:
                print(f"Moving card: '{card_name}' to '✅ Done'...")
                if move_card(card_id, done_list_id):
                    moved_count += 1
            else:
                print(f"Card already in Done: '{card_name}'")
                
    print(f"\nSuccessfully moved {moved_count} cards to '✅ Done'.")

if __name__ == "__main__":
    main()
