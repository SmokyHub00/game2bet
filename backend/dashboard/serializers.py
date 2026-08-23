from decimal import Decimal

from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import DashboardUser, Game, WalletTransaction, Referral, ChatMessage, Notification, CardGame

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    referred_by_email = serializers.SerializerMethodField()

    class Meta:
        model = DashboardUser
        fields = ['id', 'name', 'email', 'avatar', 'phone_number', 'balance', 'play_credits', 'referral_code', 'referred_by_email', 'status', 'role', 'last_active', 'created_at']

    def get_referred_by_email(self, obj):
        return obj.referred_by.email if obj.referred_by else None


class GameSerializer(serializers.ModelSerializer):
    class Meta:
        model = Game
        fields = ['id', 'name', 'category', 'status', 'players', 'revenue', 'created_at']


class WalletTransactionSerializer(serializers.ModelSerializer):
    user_email = serializers.SerializerMethodField()

    class Meta:
        model = WalletTransaction
        fields = ['id', 'user', 'user_email', 'amount', 'transaction_type', 'status', 'created_at']

    def get_user_email(self, obj):
        return obj.user.email


class ReferralSerializer(serializers.ModelSerializer):
    referrer_email = serializers.SerializerMethodField()
    referred_email = serializers.SerializerMethodField()
    referrer_name = serializers.SerializerMethodField()
    referred_name = serializers.SerializerMethodField()
    referrer_code = serializers.SerializerMethodField()
    referred_code = serializers.SerializerMethodField()

    class Meta:
        model = Referral
        fields = ['id', 'referrer_email', 'referrer_name', 'referrer_code', 'referred_email', 'referred_name', 'referred_code', 'amount', 'status', 'created_at']

    def get_referrer_email(self, obj):
        return obj.referrer.email

    def get_referred_email(self, obj):
        return obj.referred.email

    def get_referrer_name(self, obj):
        return obj.referrer.name

    def get_referred_name(self, obj):
        return obj.referred.name

    def get_referrer_code(self, obj):
        return obj.referrer.referral_code

    def get_referred_code(self, obj):
        return obj.referred.referral_code


class ChatMessageSerializer(serializers.ModelSerializer):
    sender_email = serializers.SerializerMethodField()
    sender_name = serializers.SerializerMethodField()

    class Meta:
        model = ChatMessage
        fields = ['id', 'sender', 'sender_email', 'sender_name', 'message', 'role', 'created_at']

    def get_sender_email(self, obj):
        return obj.sender.email

    def get_sender_name(self, obj):
        return obj.sender.name or obj.sender.username


class AdminLoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)


class UserRegistrationSerializer(serializers.Serializer):
    email = serializers.EmailField()
    username = serializers.CharField(min_length=3)
    name = serializers.CharField(min_length=2)
    password = serializers.CharField(min_length=6, write_only=True)
    referral_code = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)

    def validate_email(self, value):
        if DashboardUser.objects.filter(email=value).exists():
            raise serializers.ValidationError("Email already registered.")
        return value

    def validate_username(self, value):
        if DashboardUser.objects.filter(username=value).exists():
            raise serializers.ValidationError("Username already exists.")
        return value

    def validate_referral_code(self, value):
        if not value:
            return ''

        normalized = value.strip().upper()
        referrer = DashboardUser.objects.filter(referral_code__iexact=normalized, status='active').first()
        if not referrer:
            raise serializers.ValidationError('Referral code is invalid or inactive.')
        return normalized

    def create(self, validated_data):
        referral_code = (validated_data.pop('referral_code', '') or '').strip().upper()
        user = DashboardUser.objects.create_user(
            email=validated_data['email'],
            username=validated_data['username'],
            name=validated_data['name'],
            password=validated_data['password'],
            role='user',
            status='active',
            play_credits=Decimal('0.00'),
        )

        if referral_code:
            referrer = DashboardUser.objects.filter(referral_code__iexact=referral_code, status='active').first()
            if referrer:
                user.referred_by = referrer
                user.play_credits = Decimal(str(user.play_credits)) + Decimal('20.00')
                user.save()

                referrer.play_credits = Decimal(str(referrer.play_credits)) + Decimal('50.00')
                referrer.save()

                Referral.objects.create(referrer=referrer, referred=user, amount=Decimal('50.00'), status='active')

                Notification.objects.create(
                    user=user,
                    title='Referral bonus',
                    message='Your account received 20 points for joining with a valid referral code.',
                    is_read=False,
                )
                Notification.objects.create(
                    user=referrer,
                    title='Referral bonus',
                    message=f'{user.name} joined using your referral code and you received 50 points.',
                    is_read=False,
                )

        return user


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'title', 'message', 'is_read', 'created_at']


class SendNotificationSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()
    title = serializers.CharField(max_length=100)
    message = serializers.CharField()


class CardGameSerializer(serializers.ModelSerializer):
    user_email = serializers.SerializerMethodField()

    class Meta:
        model = CardGame
        fields = ['id', 'user', 'user_email', 'entry_fee', 'bet_amount', 'status', 'player_card', 'ai_card', 'result', 'winnings', 'created_at', 'updated_at']

    def get_user_email(self, obj):
        return obj.user.email


class ChangePasswordSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(min_length=6, write_only=True)
    confirm_new_password = serializers.CharField(min_length=6, write_only=True)

    def validate(self, data):
        if data['new_password'] != data['confirm_new_password']:
            raise serializers.ValidationError({'confirm_new_password': 'New passwords do not match.'})
        return data


class ProfileUpdateSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()
    name = serializers.CharField(required=False, allow_blank=True)
    avatar = serializers.CharField(required=False, allow_blank=True)


