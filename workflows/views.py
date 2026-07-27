from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status as http_status
from django.shortcuts import get_object_or_404

from .models import Workflow
from .serializer import WorkflowSubmitSerializer
from .services.dag_validator import validate_dag, DAGValidationError
from .services.materializer import materialize


class WorkflowSubmitView(APIView):
    def post(self, request):
        serializer = WorkflowSubmitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            validate_dag({"steps": serializer.validated_data["steps"]})
        except DAGValidationError as exc:
            return Response({"detail": str(exc)}, status=http_status.HTTP_400_BAD_REQUEST)

        workflow = serializer.save()
        materialize(workflow)

        return Response(
            {"id": str(workflow.id), "status": workflow.status},
            status=http_status.HTTP_201_CREATED,
        )


class WorkflowDetailView(APIView):
    def get(self, request, workflow_id):
        workflow = get_object_or_404(Workflow, id=workflow_id)

        steps = [
            {
                "step_key": s.step_key,
                "status": s.status,
                "depends_on": [d.step_key for d in s.dependencies.all()],
            }
            for s in workflow.steps.prefetch_related("dependencies")
        ]

        return Response({
            "id": str(workflow.id),
            "name": workflow.name,
            "status": workflow.status,
            "steps": steps,
        })