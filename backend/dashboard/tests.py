from decimal import Decimal

from django.test import TestCase

from .models import DashboardUser, Referral, ChatMessage, Game, Notification
from .serializers import UserRegistrationSerializer


class ReferralRewardTests(TestCase):
    def test_referral_code_registration_rewards_both_users(self):
        referrer = DashboardUser.objects.create_user(
            email='referrer@example.com',
            username='referrer',
            name='Referrer User',
            password='secret123',
            role='user',
            status='active',
            referral_code='REF123',
            play_credits=Decimal('100.00'),
        )

        serializer = UserRegistrationSerializer(
            data={
                'email': 'newuser@example.com',
                'username': 'newuser',
                'name': 'New User',
                'password': 'secret123',
                'referral_code': 'REF123',
            }
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)
        user = serializer.save()

        referrer.refresh_from_db()
        user.refresh_from_db()

        self.assertEqual(user.referred_by, referrer)
        self.assertTrue(user.referral_code)
        self.assertEqual(user.play_credits, Decimal('20.00'))
        self.assertEqual(referrer.play_credits, Decimal('150.00'))
        self.assertTrue(Referral.objects.filter(referrer=referrer, referred=user).exists())


class ChatMessageTests(TestCase):
    def test_user_can_send_chat_message(self):
        user = DashboardUser.objects.create_user(
            email='chatuser@example.com',
            username='chatuser',
            name='Chat User',
            password='secret123',
            role='user',
            status='active',
        )

        response = self.client.post(
            '/api/dashboard/chat/send/',
            {'sender_id': user.id, 'user_id': user.id, 'message': 'Hi, how can I help?', 'role': 'user'},
            content_type='application/json'
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(ChatMessage.objects.count(), 1)
        msg = ChatMessage.objects.get()
        self.assertEqual(msg.message, 'Hi, how can I help?')
        self.assertEqual(msg.user_id, user.id)


class GameStatusTests(TestCase):
    def test_admin_can_mark_game_maintenance_and_hide_from_active_list(self):
        Game.objects.create(name='Blackjack', category='Table', status='active', players=120, revenue=300)
        Game.objects.create(name='Maintenance Game', category='Table', status='maintenance', players=50, revenue=60)

        response = self.client.patch(
            '/api/dashboard/games/1/status/',
            {'status': 'maintenance'},
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['status'], 'maintenance')

        active_response = self.client.get('/api/dashboard/games/')
        self.assertEqual(active_response.status_code, 200)
        data = active_response.json()
        names = [game['name'] for game in data]
        self.assertNotIn('Maintenance Game', names)


class CardGameRoundTests(TestCase):
    def test_card_game_round_completes_and_creates_notification(self):
        user = DashboardUser.objects.create_user(
            email='carduser@example.com',
            username='carduser',
            name='Card User',
            password='secret123',
            role='user',
            status='active',
            balance=Decimal('2000.00'),
            play_credits=Decimal('200.00'),
        )

        start_response = self.client.post(
            '/api/card-game/start/',
            {'user_id': user.id, 'bet_amount': '50'},
            content_type='application/json'
        )
        self.assertEqual(start_response.status_code, 201, start_response.json())

        game_id = start_response.json()['game']['id']
        play_response = self.client.post(
            '/api/card-game/play/',
            {'game_id': game_id, 'player_card': 'A'},
            content_type='application/json'
        )

        self.assertEqual(play_response.status_code, 200, play_response.json())
        user.refresh_from_db()
        self.assertGreaterEqual(user.play_credits, Decimal('0.00'))
        self.assertTrue(Notification.objects.filter(user=user).exists())


class WalletDepositPointSyncTests(TestCase):
    def test_deposit_increases_balance_and_play_credits(self):
        user = DashboardUser.objects.create_user(
            email='walletuser@example.com',
            username='walletuser',
            name='Wallet User',
            password='secret123',
            role='user',
            status='active',
            balance=Decimal('0.00'),
            play_credits=Decimal('0.00'),
        )

        response = self.client.post(
            '/api/wallet/transaction/',
            {'user_id': user.id, 'amount': '10000', 'transaction_type': 'deposit'},
            content_type='application/json'
        )

        self.assertEqual(response.status_code, 201, response.json())
        user.refresh_from_db()
        self.assertEqual(user.balance, Decimal('10000.00'))
        self.assertEqual(user.play_credits, Decimal('10000.00'))

    def test_points_can_be_converted_back_to_cash(self):
        user = DashboardUser.objects.create_user(
            email='pointstocash@example.com',
            username='pointstocash',
            name='Point Cash User',
            password='secret123',
            role='user',
            status='active',
            balance=Decimal('0.00'),
            play_credits=Decimal('250.00'),
        )

        response = self.client.post(
            '/api/wallet/transaction/',
            {'user_id': user.id, 'amount': '120', 'transaction_type': 'points_to_cash'},
            content_type='application/json'
        )

        self.assertEqual(response.status_code, 201, response.json())
        user.refresh_from_db()
        self.assertEqual(user.balance, Decimal('120.00'))
        self.assertEqual(user.play_credits, Decimal('130.00'))


class ProfileAndSecurityTests(TestCase):
    def setUp(self):
        self.user = DashboardUser.objects.create_user(
            email='securitytest@example.com',
            username='sectest',
            name='Security Test',
            password='oldPassword123',
            role='user',
            status='active',
        )

    def test_change_password_success(self):
        response = self.client.post(
            '/api/user/change-password/',
            {
                'user_id': self.user.id,
                'current_password': 'oldPassword123',
                'new_password': 'newPassword456',
                'confirm_new_password': 'newPassword456',
            },
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('newPassword456'))

    def test_change_password_wrong_current(self):
        response = self.client.post(
            '/api/user/change-password/',
            {
                'user_id': self.user.id,
                'current_password': 'wrongPassword',
                'new_password': 'newPassword456',
                'confirm_new_password': 'newPassword456',
            },
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 400)

    def test_update_profile_avatar(self):
        response = self.client.post(
            '/api/user/update-profile/',
            {
                'user_id': self.user.id,
                'avatar': '💎',
                'name': 'Diamond Player',
            },
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.avatar, '💎')
        self.assertEqual(self.user.name, 'Diamond Player')

    def test_get_profile_stats(self):
        response = self.client.get(f'/api/user/profile-stats/?user_id={self.user.id}')
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn('user', data)
        self.assertIn('referral_stats', data)
        self.assertEqual(data['user']['email'], 'securitytest@example.com')

