from django.urls import path
from . import views

app_name = "workflows"

urlpatterns = [
    path("", views.WorkflowSubmitView.as_view(), name="submit"),
    path("<uuid:workflow_id>/", views.WorkflowDetailView.as_view(), name="detail"),
]