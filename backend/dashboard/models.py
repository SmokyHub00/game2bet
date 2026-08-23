import secrets
import string

from django.db import models
from django.contrib.auth.models import AbstractUser


class DashboardUser(AbstractUser):
    ROLE_CHOICES = [
        ('admin', 'Admin'),
        ('user', 'User'),
    ]
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('pending', 'Pending'),
        ('banned', 'Banned'),
    ]

    name = models.CharField(max_length=100, default='User')
    avatar = models.TextField(blank=True, default='')
    email = models.EmailField(unique=True)
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    balance = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    play_credits = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    referral_code = models.CharField(max_length=12, unique=True, blank=True, null=True)
    referred_by = models.ForeignKey('self', null=True, blank=True, on_delete=models.SET_NULL, related_name='referral_children')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='user')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    last_active = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'name']

    @staticmethod
    def generate_referral_code():
        alphabet = string.ascii_uppercase + string.digits
        while True:
            code = ''.join(secrets.choice(alphabet) for _ in range(8))
            if not DashboardUser.objects.filter(referral_code=code).exists():
                return code

    def save(self, *args, **kwargs):
        if not self.referral_code:
            self.referral_code = self.generate_referral_code()
        else:
            self.referral_code = self.referral_code.strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.email


class Game(models.Model):
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=50, default='Casino')
    status = models.CharField(max_length=20, default='active')
    players = models.IntegerField(default=0)
    revenue = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class WalletTransaction(models.Model):
    user = models.ForeignKey(DashboardUser, on_delete=models.CASCADE, related_name='wallet_transactions')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    TRANSACTION_TYPE_CHOICES = [
        ('deposit', 'Deposit'),
        ('withdraw', 'Withdraw'),
        ('conversion', 'Conversion'),
        ('points_to_cash', 'Points to Cash'),
    ]
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPE_CHOICES)
    status = models.CharField(max_length=20, default='completed')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.user.email} - {self.transaction_type}'


class Referral(models.Model):
    referrer = models.ForeignKey(DashboardUser, on_delete=models.CASCADE, related_name='referrals_given')
    referred = models.ForeignKey(DashboardUser, on_delete=models.CASCADE, related_name='referrals_received')
    amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    status = models.CharField(max_length=20, default='active')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.referrer.email} -> {self.referred.email}'


class ChatMessage(models.Model):
    user = models.ForeignKey(DashboardUser, on_delete=models.CASCADE, related_name='support_tickets', null=True, blank=True)
    sender = models.ForeignKey(DashboardUser, on_delete=models.CASCADE, related_name='sent_messages')
    message = models.TextField()
    role = models.CharField(max_length=20, default='user')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']


class CardGame(models.Model):
    user = models.ForeignKey(DashboardUser, on_delete=models.CASCADE, related_name='card_games')
    entry_fee = models.DecimalField(max_digits=12, decimal_places=2, default=20.00)
    bet_amount = models.DecimalField(max_digits=12, decimal_places=2)
    STATUS_CHOICES = [
        ('playing', 'Playing'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='playing')
    player_card = models.CharField(max_length=10, null=True, blank=True)
    ai_card = models.CharField(max_length=10, null=True, blank=True)
    RESULT_CHOICES = [
        ('won', 'Won'),
        ('lost', 'Lost'),
        ('tie', 'Tie'),
        ('pending', 'Pending'),
    ]
    result = models.CharField(max_length=20, choices=RESULT_CHOICES, default='pending')
    winnings = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.user.email} - CardGame #{self.id}'


class Notification(models.Model):
    user = models.ForeignKey(DashboardUser, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=100)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.user.email if self.user else "Unknown"}: {self.title}'
