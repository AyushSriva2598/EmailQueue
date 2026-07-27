from django.db import models
import uuid
from emails.models import EmailJob
# Create your models here.

class Workflow(models.Model):
    id=models.UUIDField(primary_key=True, editable=False, default=uuid.uuid4)
    name= models.CharField(max_length=255)
    dag_definition= models.JSONField()

    STATUS_CHOICES=[
        ("pending", "pending"),
        ("running", "running"),
        ("completed", "completed"),
        ("failed", "failed"),
    ]
    status=models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    created_at=models.DateTimeField(auto_now_add=True)
    updated_at= models.DateTimeField(auto_now=True)


class WorkflowStep(models.Model):
    id=models.UUIDField(primary_key=True, editable=False, default=uuid.uuid4)
    workflow=models.ForeignKey(Workflow, related_name="steps", on_delete=models.CASCADE)
    step_key= models.CharField(max_length=255)

    dependencies= models.ManyToManyField(
        "self", symmetrical=False, related_name="dependents", blank=True
    )

    task_type = models.CharField(max_length=100)
    params = models.JSONField(default=dict)

    STATUS_CHOICES = [
        ("pending", "pending"),
        ("ready", "ready"),
        ("dispatched", "dispatched"),
        ("done", "done"),
        ("failed", "failed"),
        ("skipped", "skipped"),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")

    
    email_job = models.OneToOneField(
        EmailJob, null=True, blank=True, on_delete=models.SET_NULL, related_name="workflow_step"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["workflow", "status"]),
        ]
        unique_together = [("workflow", "step_key")]