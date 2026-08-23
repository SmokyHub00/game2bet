from django.db.models import Sum
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response
import random

from .models import DashboardUser, Game, WalletTransaction, Referral, ChatMessage, Notification, CardGame
from .serializers import (
    UserSerializer,
    GameSerializer,
    WalletTransactionSerializer,
    ReferralSerializer,
    ChatMessageSerializer,
    AdminLoginSerializer,
    UserRegistrationSerializer,
    NotificationSerializer,
    CardGameSerializer,
    SendNotificationSerializer,
    ChangePasswordSerializer,
    ProfileUpdateSerializer,
)


def ensure_default_admin():
    user, created = DashboardUser.objects.get_or_create(
        email='admin@betx.com',
        defaults={
            'username': 'admin',
            'name': 'Admin User',
            'role': 'admin',
            'status': 'active',
            'balance': 2500.00,
            'is_staff': True,
            'is_superuser': True,
        },
    )

    if created or not user.check_password('admin'):
        user.set_password('admin')
        user.save()

    return user


def seed_data():
    user = ensure_default_admin()

    users = [
        {'email': 'alice@example.com', 'username': 'alice', 'name': 'Alice Johnson', 'balance': 650.50, 'status': 'active', 'role': 'user'},
        {'email': 'bob@example.com', 'username': 'bob', 'name': 'Bob Smith', 'balance': 890.25, 'status': 'active', 'role': 'user'},
        {'email': 'charlie@example.com', 'username': 'charlie', 'name': 'Charlie Brown', 'balance': 430.10, 'status': 'pending', 'role': 'user'},
    ]
    for payload in users:
        DashboardUser.objects.get_or_create(email=payload['email'], defaults={**payload})

    Game.objects.get_or_create(name='Crash', defaults={'category': 'Casino', 'status': 'active', 'players': 1200, 'revenue': 3500.00})
    Game.objects.get_or_create(name='Mines', defaults={'category': 'Casino', 'status': 'active', 'players': 980, 'revenue': 2560.00})
    Game.objects.get_or_create(name='Dice', defaults={'category': 'Dice', 'status': 'active', 'players': 760, 'revenue': 1800.00})
    Game.objects.get_or_create(name='Plinko', defaults={'category': 'Lucky', 'status': 'maintenance', 'players': 320, 'revenue': 1000.00})

    if not WalletTransaction.objects.exists():
        for user in DashboardUser.objects.filter(role='user')[:2]:
            WalletTransaction.objects.create(user=user, amount=120.00, transaction_type='deposit', status='completed')
            WalletTransaction.objects.create(user=user, amount=45.50, transaction_type='withdraw', status='completed')

    if not ChatMessage.objects.exists():
        support = DashboardUser.objects.filter(role='admin').first()
        user = DashboardUser.objects.filter(role='user').first()
        if support and user:
            ChatMessage.objects.create(sender=support, message='Welcome to the support desk. How can we help?', role='admin')
            ChatMessage.objects.create(sender=user, message='I want to know my wallet status.', role='user')


@api_view(['POST'])
def admin_login(request):
    serializer = AdminLoginSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'detail': 'Invalid credentials payload.'}, status=status.HTTP_400_BAD_REQUEST)

    ensure_default_admin()

    username = serializer.validated_data['username']
    password = serializer.validated_data['password']

    user = DashboardUser.objects.filter(username=username, role='admin').first()
    if user is None:
        user = DashboardUser.objects.filter(email=username, role='admin').first()

    if user is None or not user.check_password(password):
        return Response({'detail': 'Invalid admin credentials.'}, status=status.HTTP_401_UNAUTHORIZED)

    return Response({
        'message': 'Admin login successful',
        'user': {
            'id': user.id,
            'name': user.name,
            'email': user.email,
            'role': user.role,
        }
    })


@api_view(['POST'])
def user_login(request):
    """Login for regular users and admins"""
    serializer = AdminLoginSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'detail': 'Invalid credentials payload.'}, status=status.HTTP_400_BAD_REQUEST)

    username = serializer.validated_data['username']
    password = serializer.validated_data['password']

    # Try to find user by username first, then by email
    user = DashboardUser.objects.filter(username=username).first()
    if user is None:
        user = DashboardUser.objects.filter(email=username).first()

    # Check if user exists
    if user is None:
        return Response({'detail': 'id is wrong'}, status=status.HTTP_401_UNAUTHORIZED)

    # Check if password is correct
    if not user.check_password(password):
        return Response({'detail': 'password is wrong'}, status=status.HTTP_401_UNAUTHORIZED)

    # Check if user is banned
    if user.status == 'banned':
        return Response({'detail': 'Account is banned.'}, status=status.HTTP_403_FORBIDDEN)

    if not user.referral_code:
        user.referral_code = DashboardUser.generate_referral_code()
        user.save(update_fields=['referral_code'])

    return Response({
        'message': 'Login successful',
        'user': {
            'id': user.id,
            'name': user.name,
            'username': user.username,
            'email': user.email,
            'avatar': user.avatar,
            'role': user.role,
            'balance': float(user.balance),
            'play_credits': float(user.play_credits),
            'referral_code': user.referral_code,
            'referred_by': user.referred_by_id,
        }
    })


@api_view(['POST'])
def user_register(request):
    serializer = UserRegistrationSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'errors': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = serializer.save()
        return Response({
            'message': 'Account created successfully',
            'user': {
                'id': user.id,
                'name': user.name,
                'username': user.username,
                'email': user.email,
                'avatar': user.avatar,
                'role': user.role,
                'play_credits': float(user.play_credits),
                'referral_code': user.referral_code,
                'referred_by': user.referred_by_id,
            }
        }, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
def dashboard_summary(request):
    seed_data()
    total_users = DashboardUser.objects.filter(role='user').count()
    active_users = DashboardUser.objects.filter(role='user', status='active').count()
    total_balance = DashboardUser.objects.filter(role='user').aggregate(total=Sum('balance'))['total'] or 0
    total_revenue = Game.objects.aggregate(total=Sum('revenue'))['total'] or 0
    total_referrals = Referral.objects.count()

    return Response({
        'total_users': total_users,
        'active_users': active_users,
        'total_balance': float(total_balance),
        'total_revenue': float(total_revenue),
        'total_referrals': total_referrals,
        'recent_users': UserSerializer(DashboardUser.objects.filter(role='user').order_by('-created_at')[:5], many=True).data,
        'games': GameSerializer(Game.objects.filter(status='active').order_by('-players')[:4], many=True).data,
    })


@api_view(['GET'])
def user_list(request):
    users = DashboardUser.objects.order_by('-created_at')
    return Response(UserSerializer(users, many=True).data)


@api_view(['GET'])
def game_list(request):
    games = Game.objects.filter(status='active').order_by('-players')
    return Response(GameSerializer(games, many=True).data)


@api_view(['PATCH'])
def update_game_status(request, game_id):
    """Update a game status for admin maintenance toggling."""
    try:
        game = Game.objects.get(id=game_id)
    except Game.DoesNotExist:
        return Response({'detail': 'Game not found.'}, status=status.HTTP_404_NOT_FOUND)

    status_value = request.data.get('status')
    if status_value not in ['active', 'maintenance']:
        return Response({'detail': 'Status must be active or maintenance.'}, status=status.HTTP_400_BAD_REQUEST)

    game.status = status_value
    game.save(update_fields=['status'])
    return Response(GameSerializer(game).data, status=status.HTTP_200_OK)


@api_view(['GET'])
def wallet_list(request):
    transactions = WalletTransaction.objects.order_by('-created_at')
    return Response(WalletTransactionSerializer(transactions, many=True).data)


@api_view(['GET'])
def referral_list(request):
    referrals = Referral.objects.filter(referrer__status='active', referred__status='active').order_by('-created_at')
    return Response(ReferralSerializer(referrals, many=True).data)


@api_view(['GET'])
def chat_list(request):
    """List all support tickets (users with chats) for admin dashboard."""
    user_chats = ChatMessage.objects.filter(user__isnull=False).values('user').distinct()
    users = DashboardUser.objects.filter(id__in=[uc['user'] for uc in user_chats])
    return Response(UserSerializer(users, many=True).data)


@api_view(['GET'])
def chat_user_messages(request, user_id):
    """Get chat messages for a specific user (used by user and admin)."""
    try:
        user = DashboardUser.objects.get(id=user_id)
    except DashboardUser.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    chats = ChatMessage.objects.filter(user=user).order_by('created_at')
    return Response(ChatMessageSerializer(chats, many=True).data)


@api_view(['POST'])
def chat_send(request):
    """Send a chat message. If role is 'user', user_id is required. If role is 'admin', user_id specifies which user's ticket to reply to."""
    sender_id = request.data.get('sender_id')
    user_id = request.data.get('user_id')
    message = request.data.get('message', '').strip()
    role = request.data.get('role', 'user')

    if not user_id:
        return Response({'detail': 'user_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

    if not message:
        return Response({'detail': 'Message is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        support_user = DashboardUser.objects.get(id=user_id)
    except DashboardUser.DoesNotExist:
        return Response({'detail': 'Target user not found.'}, status=status.HTTP_404_NOT_FOUND)

    sender = None
    if sender_id:
        sender = DashboardUser.objects.filter(id=sender_id).first()

    if sender is None:
        if role == 'admin':
            sender = DashboardUser.objects.filter(role='admin').first() or ensure_default_admin()
        else:
            sender = support_user

    if role not in ['user', 'admin']:
        return Response({'detail': 'Invalid chat role.'}, status=status.HTTP_400_BAD_REQUEST)

    chat = ChatMessage.objects.create(user=support_user, sender=sender, message=message, role=role)

    if role == 'admin':
        Notification.objects.create(
            user=support_user,
            title='Support Reply',
            message=f'Support: "{message[:60]}..."' if len(message) > 60 else f'Support: "{message}"',
            is_read=False,
        )

    return Response(ChatMessageSerializer(chat).data, status=status.HTTP_201_CREATED)


@api_view(['DELETE'])
def delete_user(request, user_id):
    """Delete a user record and all related data."""
    try:
        user = DashboardUser.objects.get(id=user_id)
    except DashboardUser.DoesNotExist:
        return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

    user.delete()
    return Response({'message': 'User deleted successfully'}, status=status.HTTP_200_OK)


@api_view(['POST'])
def wallet_transaction(request):
    """Create wallet deposit, withdrawal, or cash-to-credits conversion."""
    from decimal import Decimal
    
    user_id = request.data.get('user_id')
    amount = request.data.get('amount')
    transaction_type = request.data.get('transaction_type')

    if not user_id or amount is None or not transaction_type:
        return Response({'detail': 'user_id, amount, and transaction_type are required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = DashboardUser.objects.get(id=user_id)
    except DashboardUser.DoesNotExist:
        return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

    try:
        amount_value = Decimal(str(amount))
    except (TypeError, ValueError):
        return Response({'detail': 'Amount must be a valid number.'}, status=status.HTTP_400_BAD_REQUEST)

    if amount_value <= 0:
        return Response({'detail': 'Amount must be greater than zero.'}, status=status.HTTP_400_BAD_REQUEST)

    if transaction_type not in ['deposit', 'withdraw', 'conversion', 'points_to_cash']:
        return Response({'detail': 'Invalid transaction type.'}, status=status.HTTP_400_BAD_REQUEST)

    if transaction_type == 'withdraw' and user.balance < amount_value:
        return Response({'detail': 'Insufficient funds for withdrawal.'}, status=status.HTTP_400_BAD_REQUEST)

    if transaction_type == 'conversion' and user.balance < amount_value:
        return Response({'detail': 'Insufficient funds for conversion.'}, status=status.HTTP_400_BAD_REQUEST)

    if transaction_type == 'points_to_cash' and user.play_credits < amount_value:
        return Response({'detail': 'Insufficient points for cash conversion.'}, status=status.HTTP_400_BAD_REQUEST)

    if transaction_type == 'deposit':
        user.balance = user.balance + amount_value
    elif transaction_type == 'withdraw':
        user.balance = user.balance - amount_value
    elif transaction_type == 'conversion':
        user.balance = user.balance - amount_value
        user.play_credits = user.play_credits + amount_value
    elif transaction_type == 'points_to_cash':
        user.play_credits = user.play_credits - amount_value
        user.balance = user.balance + amount_value

    user.save(update_fields=['balance', 'play_credits'])

    transaction = WalletTransaction.objects.create(
        user=user,
        amount=amount_value,
        transaction_type=transaction_type,
        status='completed',
    )

    notification_title = 'Wallet Update'
    if transaction_type == 'deposit':
        message = f'Your deposit of ${amount_value:.2f} was successful.'
    elif transaction_type == 'withdraw':
        message = f'Your withdrawal of ${amount_value:.2f} was processed successfully.'
    elif transaction_type == 'points_to_cash':
        message = f'You converted ${amount_value:.2f} from play credits to cash successfully.'
    else:
        message = f'You converted ${amount_value:.2f} into play credits successfully.'

    Notification.objects.create(
        user=user,
        title=notification_title,
        message=message,
        is_read=False,
    )

    result = {
        'message': 'Wallet transaction successful',
        'user_balance': float(user.balance),
        'transaction': {
            'id': transaction.id,
            'amount': str(transaction.amount),
            'transaction_type': transaction.transaction_type,
            'status': transaction.status,
            'created_at': transaction.created_at.isoformat() if hasattr(transaction, 'created_at') else None,
        },
        'notification': {
            'title': notification_title,
            'message': message,
            'user_id': user.id,
        },
    }
    return Response(result, status=status.HTTP_201_CREATED)

@api_view(['GET'])
def user_notifications(request):
    """Get notifications for logged-in user"""
    user_id = request.GET.get('user_id')
    if not user_id:
        return Response({'detail': 'user_id is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        notifications = Notification.objects.filter(user_id=user_id).order_by('-created_at')
        return Response(NotificationSerializer(notifications, many=True).data)
    except Exception as e:
        return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
def send_notification(request):
    """Admin endpoint to send notification to a user"""
    serializer = SendNotificationSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'errors': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        user_id = serializer.validated_data['user_id']
        user = DashboardUser.objects.get(id=user_id)
        
        notification = Notification.objects.create(
            user=user,
            title=serializer.validated_data['title'],
            message=serializer.validated_data['message']
        )
        
        return Response({
            'message': 'Notification sent successfully',
            'notification': NotificationSerializer(notification).data
        }, status=status.HTTP_201_CREATED)
    except DashboardUser.DoesNotExist:
        return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['DELETE'])
def delete_notification(request, notification_id):
    """Delete a notification."""
    try:
        notification = Notification.objects.get(id=notification_id)
    except Notification.DoesNotExist:
        return Response({'detail': 'Notification not found'}, status=status.HTTP_404_NOT_FOUND)

    notification.delete()
    return Response({'message': 'Notification deleted successfully'}, status=status.HTTP_200_OK)


@api_view(['POST'])
def card_game_start(request):
    """Start a new card game with AI."""
    from decimal import Decimal
    
    user_id = request.data.get('user_id')
    bet_amount = request.data.get('bet_amount')
    
    if not user_id or bet_amount is None:
        return Response({'detail': 'user_id and bet_amount are required.'}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        user = DashboardUser.objects.get(id=user_id)
    except DashboardUser.DoesNotExist:
        return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
    
    try:
        bet_value = Decimal(str(bet_amount))
    except (TypeError, ValueError):
        return Response({'detail': 'Bet amount must be a valid number.'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Entry fee is 20 points, charge directly from the user's play credits.
    entry_fee = Decimal('20.00')
    total_cost = entry_fee + bet_value

    if user.play_credits < total_cost:
        return Response({
            'detail': f'Insufficient points. You need {total_cost} points (20 entry fee + {bet_value} bet).',
            'current_points': float(user.play_credits),
            'required': float(total_cost)
        }, status=status.HTTP_400_BAD_REQUEST)

    user.play_credits = user.play_credits - total_cost
    user.save(update_fields=['play_credits'])
    
    # Create card game session
    game = CardGame.objects.create(
        user=user,
        entry_fee=entry_fee,
        bet_amount=bet_value,
        status='playing',
        result='pending'
    )
    
    return Response({
        'message': 'Game started successfully',
        'game_id': game.id,
        'user_balance': float(user.play_credits),
        'game': CardGameSerializer(game).data
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
def card_game_play(request):
    """Play a card and finish the game."""
    from decimal import Decimal
    
    game_id = request.data.get('game_id')
    player_card = request.data.get('player_card')
    
    if not game_id or not player_card:
        return Response({'detail': 'game_id and player_card are required.'}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        game = CardGame.objects.get(id=game_id)
    except CardGame.DoesNotExist:
        return Response({'detail': 'Game not found'}, status=status.HTTP_404_NOT_FOUND)
    
    if game.status != 'playing':
        return Response({'detail': 'Game is not in playing state.'}, status=status.HTTP_400_BAD_REQUEST)
    
    # AI picks a random card
    cards = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']
    ai_card = random.choice(cards)
    
    # Determine winner (higher card wins, Ace is highest)
    card_values = {'2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14}
    player_value = card_values.get(player_card, 0)
    ai_value = card_values.get(ai_card, 0)
    
    game.player_card = player_card
    game.ai_card = ai_card
    
    if player_value > ai_value:
        game.result = 'won'
        game.winnings = game.bet_amount * 2
        game.user.play_credits = game.user.play_credits + game.winnings
    elif player_value < ai_value:
        game.result = 'lost'
        game.winnings = Decimal('0.00')
    else:
        game.result = 'tie'
        game.winnings = game.bet_amount
        game.user.play_credits = game.user.play_credits + game.winnings

    game.status = 'completed'
    game.save()
    game.user.save(update_fields=['play_credits'])
    if game.result == 'won':
        message = f'Congratulations! You won ${game.winnings:.2f}!'
    elif game.result == 'lost':
        message = f'Sorry, you lost this round. Better luck next time!'
    else:
        message = f'It\'s a tie! You got back your bet amount of ${game.winnings:.2f}.'
    
    Notification.objects.create(
        user=game.user,
        title='Card Game Result',
        message=message,
        is_read=False,
    )
    
    return Response({
        'message': 'Game completed',
        'game': CardGameSerializer(game).data,
        'user_balance': float(game.user.play_credits),
        'result': game.result,
        'player_card': player_card,
        'ai_card': ai_card,
        'winnings': float(game.winnings)
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
def card_game_history(request):
    """Get user's card game history."""
    user_id = request.GET.get('user_id')
    
    if not user_id:
        return Response({'detail': 'user_id is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        games = CardGame.objects.filter(user_id=user_id).order_by('-created_at')[:20]
        return Response(CardGameSerializer(games, many=True).data)
    except Exception as e:
        return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
def user_change_password(request):
    """Change user password"""
    serializer = ChangePasswordSerializer(data=request.data)
    if not serializer.is_valid():
        first_err = next(iter(serializer.errors.values()))[0] if serializer.errors else 'Invalid input.'
        return Response({'errors': serializer.errors, 'detail': first_err}, status=status.HTTP_400_BAD_REQUEST)

    user_id = serializer.validated_data['user_id']
    current_password = serializer.validated_data['current_password']
    new_password = serializer.validated_data['new_password']

    try:
        user = DashboardUser.objects.get(id=user_id)
    except DashboardUser.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    if not user.check_password(current_password):
        return Response({'detail': 'Current password is incorrect.'}, status=status.HTTP_400_BAD_REQUEST)

    user.set_password(new_password)
    user.save()

    Notification.objects.create(
        user=user,
        title='Security Update',
        message='Your account password has been changed successfully.',
        is_read=False,
    )

    return Response({'message': 'Password changed successfully.'}, status=status.HTTP_200_OK)


@api_view(['POST'])
def user_update_profile(request):
    """Update user profile information like avatar or name"""
    serializer = ProfileUpdateSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'errors': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

    user_id = serializer.validated_data['user_id']
    try:
        user = DashboardUser.objects.get(id=user_id)
    except DashboardUser.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    if 'name' in serializer.validated_data and serializer.validated_data['name']:
        user.name = serializer.validated_data['name'].strip()
    if 'avatar' in serializer.validated_data:
        user.avatar = serializer.validated_data['avatar'].strip()

    user.save()

    return Response({
        'message': 'Profile updated successfully',
        'user': {
            'id': user.id,
            'name': user.name,
            'username': user.username,
            'email': user.email,
            'avatar': user.avatar,
            'role': user.role,
            'balance': float(user.balance),
            'play_credits': float(user.play_credits),
            'referral_code': user.referral_code,
            'referred_by': user.referred_by_id,
        }
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
def user_profile_stats(request):
    """Get detailed user profile and referral statistics"""
    user_id = request.GET.get('user_id')
    if not user_id:
        return Response({'detail': 'user_id is required'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = DashboardUser.objects.get(id=user_id)
    except DashboardUser.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    user_referrals = Referral.objects.filter(referrer=user)
    total_referrals = user_referrals.count()
    successful_referrals = user_referrals.filter(status='active').count()
    total_rewards = user_referrals.aggregate(total=Sum('amount'))['total'] or 0.00

    return Response({
        'user': {
            'id': user.id,
            'name': user.name,
            'username': user.username,
            'email': user.email,
            'avatar': user.avatar,
            'role': user.role,
            'status': user.status,
            'balance': float(user.balance),
            'play_credits': float(user.play_credits),
            'phone_number': user.phone_number,
            'referral_code': user.referral_code,
            'created_at': user.created_at,
        },
        'referral_stats': {
            'referral_code': user.referral_code,
            'total_referrals': total_referrals,
            'successful_referrals': successful_referrals,
            'total_rewards': float(total_rewards),
        }
    })

@api_view(['POST'])
def claim_phone_bonus(request):
    """Claim a $5 bonus for adding a phone number."""
    user_id = request.data.get('user_id')
    phone_number = request.data.get('phone_number')

    if not user_id or not phone_number:
        return Response({'detail': 'User ID and phone number are required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = DashboardUser.objects.get(id=user_id)
    except DashboardUser.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    if user.phone_number:
        return Response({'detail': 'You have already added a phone number and claimed the bonus.'}, status=status.HTTP_400_BAD_REQUEST)

    # In a real app, we would validate and verify the phone number here.
    user.phone_number = f"+1 {phone_number}"
    user.balance = user.balance + Decimal('5.00')
    user.save(update_fields=['phone_number', 'balance'])

    Notification.objects.create(
        user=user,
        title='Phone Bonus',
        message='You received a $5 bonus for adding your phone number!',
        is_read=False,
    )

    return Response({
        'message': 'Phone number added and bonus claimed successfully!',
        'balance': float(user.balance),
        'phone_number': user.phone_number,
    }, status=status.HTTP_200_OK)

@api_view(['POST'])
def user_forgot_password(request):
    """Reset password to a temporary one and return it (Prototype only)."""
    email = request.data.get('email')
    if not email:
        return Response({'detail': 'Email is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = DashboardUser.objects.get(email=email)
    except DashboardUser.DoesNotExist:
        # Prevent email enumeration by still returning success (optional, but typical)
        # However, for a prototype, we can return the error so the user knows
        return Response({'detail': 'No account found with this email address.'}, status=status.HTTP_404_NOT_FOUND)

    import random
    import string
    temp_password = ''.join(random.choices(string.ascii_letters + string.digits, k=10)) + '!'
    
    user.set_password(temp_password)
    user.save()

    Notification.objects.create(
        user=user,
        title='Password Reset',
        message='Your password was recently reset.',
        is_read=False,
    )

    return Response({
        'message': f'Password successfully reset. Your temporary password is: {temp_password} . Please login and change it immediately.'
    }, status=status.HTTP_200_OK)


