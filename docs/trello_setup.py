import csv
import requests
import json
import os
import sys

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
CSV_PATH = os.path.join(os.path.dirname(__file__), "hydrawatch_trello_setup.csv")

# Force UTF-8 stdout encoding for Windows console compatibility
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

def get_existing_lists():
    url = f"{BASE_URL}/boards/{BOARD_ID}/lists"
    query = {'key': API_KEY, 'token': TOKEN}
    res = requests.get(url, params=query)
    if res.status_code == 200:
        return {l['name']: l['id'] for l in res.json()}
    else:
        print(f"Error fetching existing lists: {res.text}")
        return {}

def get_board_cards():
    url = f"{BASE_URL}/boards/{BOARD_ID}/cards"
    query = {'key': API_KEY, 'token': TOKEN}
    res = requests.get(url, params=query)
    if res.status_code == 200:
        return res.json()
    else:
        print(f"Error fetching board cards: {res.text}")
        return []

def create_list(name, pos='bottom'):
    url = f"{BASE_URL}/boards/{BOARD_ID}/lists"
    query = {'name': name, 'pos': pos, 'key': API_KEY, 'token': TOKEN}
    res = requests.post(url, params=query)
    if res.status_code == 200:
        return res.json()['id']
    else:
        print(f"Error creating list '{name}': {res.text}")
        return None

def create_card(list_id, name, desc):
    url = f"{BASE_URL}/cards"
    query = {
        'idList': list_id,
        'name': name,
        'desc': desc,
        'key': API_KEY,
        'token': TOKEN
    }
    res = requests.post(url, params=query)
    if res.status_code == 200:
        card = res.json()
        print(f"  [Card Created] {name}")
        return card['id']
    else:
        print(f"  [Error] Creating card '{name}': {res.text}")
        return None

def create_checklist(card_id, title, items):
    url = f"{BASE_URL}/cards/{card_id}/checklists"
    query = {'name': title, 'key': API_KEY, 'token': TOKEN}
    res = requests.post(url, params=query)
    if res.status_code == 200:
        checklist_id = res.json()['id']
        for item in items:
            item_name = item.strip().replace('[ ] ', '').replace('[x] ', '')
            if item_name:
                item_url = f"{BASE_URL}/checklists/{checklist_id}/checkItems"
                item_query = {'name': item_name, 'key': API_KEY, 'token': TOKEN}
                requests.post(item_url, params=item_query)

def main():
    print("Connecting to Trello API...")
    existing_lists = get_existing_lists()
    print(f"Found {len(existing_lists)} existing lists.")

    print("Fetching existing cards from board...")
    existing_cards = get_board_cards()
    existing_card_names = {c['name']: c['id'] for c in existing_cards}
    print(f"Found {len(existing_cards)} existing cards.")

    target_lists = [
        "📌 Project Resources",
        "🧠 Brainstorming",
        "🚀 Sprint 0 (Foundation)",
        "📋 Product Backlog",
        "🚀 Sprint Backlog",
        "🟡 In Progress",
        "👀 Code Review",
        "🧪 Testing",
        "✅ Done",
        "❌ Blocked",
        "💡 Future Features"
    ]

    list_map = {}
    for idx, list_name in enumerate(target_lists):
        if list_name in existing_lists:
            list_map[list_name] = existing_lists[list_name]
        else:
            lid = create_list(list_name, pos=idx + 1)
            if lid:
                list_map[list_name] = lid
                print(f"Created List: {list_name}")

    if not os.path.exists(CSV_PATH):
        # Fallback to look in the same directory as script if not found in root
        local_csv = os.path.join(os.path.dirname(__file__), 'hydrawatch_trello_setup.csv')
        if os.path.exists(local_csv):
            global CSV_PATH
            CSV_PATH = local_csv
        else:
            print(f"CSV file not found at {CSV_PATH}")
            return

    print("\nPopulating Cards from CSV...")
    with open(CSV_PATH, mode='r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            list_name = row['List Name'].strip()
            card_name = row['Card Name'].strip()
            epic = row.get('Epic / Component', '').strip()
            desc_text = row.get('Description', '').strip()
            deps = row.get('Dependencies', '').strip()
            estimate = row.get('Estimate (Story Points / Time)', '').strip()
            assignee = row.get('Assignee Role', '').strip()
            priority = row.get('Priority', '').strip()
            labels = row.get('Labels', '').strip()
            checklist_str = row.get('Checklist Items', '').strip()

            target_list_id = list_map.get(list_name)
            if not target_list_id:
                target_list_id = create_list(list_name)
                list_map[list_name] = target_list_id

            formatted_desc = f"""### {card_name}

**Epic / Component:** {epic}
**Priority:** {priority}
**Estimate:** {estimate}
**Assignee Role:** {assignee}
**Dependencies:** {deps}
**Labels:** {labels}

---

### Description
{desc_text}
"""
            if card_name in existing_card_names:
                print(f"  [Card Exists] {card_name} - skipping creation")
                card_id = existing_card_names[card_name]
            else:
                card_id = create_card(target_list_id, card_name, formatted_desc)
                if card_id and checklist_str:
                    items = [i for i in checklist_str.split(',') if i.strip()]
                    if items:
                        create_checklist(card_id, "Acceptance Criteria", items)

    print("\nHydraWatch Trello Board Setup Successfully Completed!")

if __name__ == "__main__":
    main()
