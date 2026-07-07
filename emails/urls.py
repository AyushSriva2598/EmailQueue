from django.urls import path
from .views import SendEmailView, EmailJobDetailView

urlpatterns = [
    path("send-email/", SendEmailView.as_view(), name="send-email"),
    path("emails/<uuid:job_id>/", EmailJobDetailView.as_view(), name="email-detail"),
]