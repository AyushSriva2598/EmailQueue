from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import NotFound
from django.utils import timezone
from datetime import timedelta

from .models import EmailJob
from emails.serializers import EmailJobCreateSerializer, EmailJobSerializer
from emails.services.idempotency import get_or_create_email_job
from emails.worker.reaper import STUCK_THRESHOLD_SECONDS

# Create your views here.
class StatsView(APIView):
    def get(self, request):
        # BLANK 1
        pending = EmailJob.objects.filter(status=EmailJob.Status.PENDING).count()
        processing = EmailJob.objects.filter(status=EmailJob.Status.PROCESSING).count()
        sent = EmailJob.objects.filter(status=EmailJob.Status.SENT).count()
        dead_letter = EmailJob.objects.filter(status=EmailJob.Status.DEAD_LETTER).count()

        # BLANK 2
        stuck_cutoff = timezone.now() - timedelta(seconds=STUCK_THRESHOLD_SECONDS)
        stuck_processing = EmailJob.objects.filter(
            status=EmailJob.Status.PROCESSING,
            updated_at__lt=stuck_cutoff,
        ).count()

        return Response({
            "pending": pending,
            "processing": processing,
            "sent": sent,
            "dead_letter": dead_letter,
            "stuck_processing": stuck_processing,
            "checked_at": timezone.now(),
        })




class DeadLetterListView(APIView):
    def get(self, request):
        jobs= EmailJob.objects.filter(status=EmailJob.Status.DEAD_LETTER).order_by("-updated_at")
        serializer=EmailJobSerializer(jobs, many=True)

        return Response(serializer.data)

class ReplayDeadLetterView(APIView):
    def post(self, request, job_id):
        try:
            job=EmailJob.objects.get(id=job_id)
        except EmailJob.DoesNotExist:
            raise NotFound(f"No email job with id {job_id}")
        
        if job.status is not EmailJob.Status.DEAD_LETTER:
            return Response(
                {"detail": "Only dead-lettered jobs can be replayed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        job.status=EmailJob.Status.PENDING
        job.attempts=0
        job.next_attempt_at=timezone.now()
        job.last_error=None

        job.save(update_fields=["status", "attempts", "next_attempt_at", "last_error"])

        return Response(EmailJobSerializer(job).data)


class SendEmailView(APIView):
    def post(self, request):
        serializer= EmailJobCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception= True)

        job , created =get_or_create_email_job(** serializer.validated_data)

        response_data=EmailJobSerializer(job).data
        response_status= status.HTTP_202_ACCEPTED if created else status.HTTP_200_OK
        return Response(response_data, status=response_status)
    
class EmailJobDetailView(APIView):
    def get(self, request, job_id):
        try:
            job = EmailJob.objects.get(id=job_id)
        except EmailJob.DoesNotExist:
            raise NotFound(f"No email job with id {job_id}")

        return Response(EmailJobSerializer(job).data)
        