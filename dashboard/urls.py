from django.urls import path
from .views import overview, workflow_detail, overview_api, workflow_detail_api

urlpatterns = [
    path("", overview, name="overview"),
    path("details/<uuid:workflow_id>/", workflow_detail, name="workflow_detail"),
    path("api/overview/", overview_api, name="overview_api"),
    path("api/details/<uuid:workflow_id>/", workflow_detail_api, name="workflow_detail_api"),
]