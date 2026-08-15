#!/usr/bin/env python
import os
import django
from decimal import Decimal
import json
import urllib.request
import urllib.error

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'gamebet_backend.settings')
django.setup()

from dashboard.models import DashboardUser, CardGame

# Get test user
user = DashboardUser.objects.get(email='test_win@example.com')
print(f"User ID: {user.id}, Current Play Credits: {user.play_credits}")

# Create a new game in playing state
game = CardGame.objects.create(
    user=user,
    entry_fee=Decimal('20'),
    bet_amount=Decimal('100'),
    status='playing'
)
print(f"Created game ID: {game.id} in status: {game.status}")
print(f"User play_credits before game: {user.play_credits}")

# Now simulate what the API does
url = "http://localhost:8000/api/card-game/play/"
payload = {
    "game_id": game.id,
    "player_card": "K"
}

print(f"\nMaking API call to {url}")
print(f"Payload: {json.dumps(payload)}")

try:
    data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'}, method='POST')
    with urllib.request.urlopen(req) as response:
        print(f"Status Code: {response.status}")
        response_data = json.loads(response.read().decode('utf-8'))
        print(f"Response:")
        print(json.dumps(response_data, indent=2, default=str))
        
        print(f"\nKey values from response:")
        print(f"  user_balance: {response_data.get('user_balance')}")
        print(f"  winnings: {response_data.get('winnings')}")
        print(f"  result: {response_data.get('result')}")
except urllib.error.HTTPError as e:
    print(f"HTTP Error: {e.code}")
    print(f"Response: {e.read().decode('utf-8')}")
except Exception as e:
    print(f"Error: {e}")
