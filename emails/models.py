from django.db import models
import uuid

# Create your models here.
class EmailJob(models.Model):
    class Status(models.TextChoices):
        PENDING =  "pending", "Pending"
        PROCESSING= "processing", "Processing"
        SENT = "sent", "Sent"
        DEAD_LETTER= "dead_letter","Dead Letter"


    id=models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    #Idempotence key = to check duplicacy of request...!!!!
    idempotency_key=models.CharField(max_length=255, unique=True, null=True, blank=True)

    recipient=models.EmailField()
    subject=models.CharField(max_length=255)
    body=models.TextField()
    status=models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)

    attempts= models.PositiveIntegerField(default=0)
    max_attempts= models.PositiveIntegerField(default=5)

    next_attempt_at= models.DateTimeField(auto_now_add=True)

    last_error= models.TextField(null=True, blank=True)

    created_at= models.DateTimeField(auto_now_add=True)
    updated_at= models.DateTimeField(auto_now=True)


    class Meta:
        db_table: "EmailJob"
        indexes= [models.Index(
            fields=["status","next_attempt_at"],
            name="idx+status_next_attempt",
        ),
    ]