from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import NotFound

from .models import EmailJob
from emails.serializers import EmailJobCreateSerializer, EmailJobSerializer
from emails.services.idempotency import get_or_create_email_job

# Create your views here.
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
        