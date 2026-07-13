from django.urls import path
from .views import SendEmailView, EmailJobDetailView, DeadLetterListView, ReplayDeadLetterView

urlpatterns = [
    path("send-email/", SendEmailView.as_view(), name="send-email"),
    path("emails/<uuid:job_id>/", EmailJobDetailView.as_view(), name="email-detail"),
    path("dead-letters/", DeadLetterListView.as_view(), name="dead-letter-list"),
    path("dead-letters/<uuid:job_id>/replay/", ReplayDeadLetterView.as_view(), name="dead-letter-replay"),
]