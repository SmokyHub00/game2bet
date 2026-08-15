#!/usr/bin/env python
import os
import django
from decimal import Decimal

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'gamebet_backend.settings')
django.setup()

from dashboard.models import DashboardUser, CardGame

# Get or create a test user
user, created = DashboardUser.objects.get_or_create(
    email='test_win@example.com',
    defaults={
        'username': 'testwinner',
        'name': 'Test Winner',
        'balance': Decimal('10000'),
        'play_credits': Decimal('5000'),
        'role': 'user',
        'status': 'active'
    }
)

if created or not user.check_password('test123'):
    user.set_password('test123')
    user.save()

print(f"User: {user.email}, Balance: {user.balance}, Play Credits Before: {user.play_credits}")

# Create a test game in playing state
game, _ = CardGame.objects.get_or_create(
    user=user,
    status='playing',
    defaults={
        'entry_fee': Decimal('20'),
        'bet_amount': Decimal('100'),
    }
)
print(f"Game created: ID={game.id}, Status={game.status}, Bet={game.bet_amount}")

# Simulate the play logic
if game.status == 'playing':
    game.player_card = 'A'
    game.ai_card = '2'
    
    card_values = {'2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14}
    player_value = card_values.get(game.player_card, 0)
    ai_value = card_values.get(game.ai_card, 0)
    
    if player_value > ai_value:
        game.result = 'won'
        game.winnings = game.bet_amount * 2
        user.play_credits = user.play_credits + game.winnings
        print(f"Player wins! Winnings: {game.winnings}, New play_credits will be: {user.play_credits}")
    else:
        game.result = 'lost'
        game.winnings = Decimal('0.00')
    
    game.status = 'completed'
    game.save()
    user.save(update_fields=['play_credits'])
    
    print(f"After save - User Play Credits: {user.play_credits}, Game Winnings: {game.winnings}")
    
    # Verify it was saved
    user.refresh_from_db()
    game.refresh_from_db()
    print(f"After refresh - User Play Credits: {user.play_credits}, Game Status: {game.status}, Result: {game.result}")
    print(f"Test user ID: {user.id}, Game ID: {game.id}")
