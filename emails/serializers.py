# emails/serializers.py
from rest_framework import serializers
from emails.models import EmailJob


class EmailJobCreateSerializer(serializers.Serializer):
    idempotency_key = serializers.CharField(max_length=255, required=False, allow_null=True)
    recipient = serializers.EmailField()
    subject = serializers.CharField(max_length=255)
    body = serializers.CharField()


class EmailJobSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmailJob
        fields = [
            "id",
            "status",
            "recipient",
            "subject",
            "attempts",
            "max_attempts",
            "last_error",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields