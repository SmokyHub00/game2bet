import site

from django.contrib import admin
from .models import DashboardUser, Game, WalletTransaction, Referral

# Register your models here.
admin.site.register(DashboardUser)
admin.site.register(Game)
admin.site.register(WalletTransaction)
admin.site.register(Referral)