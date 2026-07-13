# Register your models here.
from django.contrib import admin
from emails.models import EmailJob

@admin.register(EmailJob)
class EmailJobAdmin(admin.ModelAdmin):
    list_display = ["id", "recipient", "status", "attempts", "next_attempt_at", "updated_at"]
    list_filter = ["status"]
    search_fields = ["recipient", "idempotency_key"]