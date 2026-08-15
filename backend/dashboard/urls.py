from django.urls import path
from . import views

urlpatterns = [
    path('admin/login/', views.admin_login, name='admin_login'),
    path('user/login/', views.user_login, name='user_login'),
    path('user/register/', views.user_register, name='user_register'),
    path('dashboard/summary/', views.dashboard_summary, name='dashboard_summary'),
    path('dashboard/users/', views.user_list, name='user_list'),
    path('dashboard/users/<int:user_id>/delete/', views.delete_user, name='delete_user'),
    path('dashboard/games/', views.game_list, name='game_list'),
    path('dashboard/games/<int:game_id>/status/', views.update_game_status, name='update_game_status'),
    path('dashboard/wallets/', views.wallet_list, name='wallet_list'),
    path('dashboard/referrals/', views.referral_list, name='referral_list'),
    path('dashboard/chat/', views.chat_list, name='chat_list'),
    path('dashboard/chat/<int:user_id>/messages/', views.chat_user_messages, name='chat_user_messages'),
    path('dashboard/chat/send/', views.chat_send, name='chat_send'),
    path('wallet/transaction/', views.wallet_transaction, name='wallet_transaction'),
    path('notifications/user/', views.user_notifications, name='user_notifications'),
    path('notifications/send/', views.send_notification, name='send_notification'),
    path('notifications/<int:notification_id>/delete/', views.delete_notification, name='delete_notification'),
    path('card-game/start/', views.card_game_start, name='card_game_start'),
    path('card-game/play/', views.card_game_play, name='card_game_play'),
    path('card-game/history/', views.card_game_history, name='card_game_history'),
]
