from django.shortcuts import render, get_object_or_404
from django.http import JsonResponse
from django.db.models import Count
from emails.models import EmailJob
from workflows.models import Workflow, WorkflowStep


def overview(request):
    queue_depth = (
        EmailJob.objects
        .values("status")
        .annotate(count=Count("id"))
    )

    recent_workflows = (
        Workflow.objects
        .order_by("-created_at")[:20]
    )

    context = {
        "queue_depth": queue_depth,
        "recent_workflows": recent_workflows,
    }
    return render(request, "dashboard/overview.html", context)


def workflow_detail(request, workflow_id):
    workflow = get_object_or_404(Workflow, id=workflow_id)

    steps = (
        workflow.steps
        .prefetch_related("dependencies")
        .order_by("created_at")
    )

    steps_json = [
        {
            "id": str(step.id),
            "step_key": step.step_key,
            "status": step.status,
            "depends_on": [str(dep.id) for dep in step.dependencies.all()],
        }
        for step in steps
    ]

    context = {
        "workflow": workflow,
        "steps": steps,
        "steps_json": steps_json,
    }
    return render(request, "dashboard/workflow_detail.html", context)


def overview_api(request):
    workflows = Workflow.objects.order_by("-created_at")[:30]
    wf_list = []
    for wf in workflows:
        steps = wf.steps.all()
        total = steps.count()
        done = steps.filter(status="done").count()
        wf_list.append({
            "id": str(wf.id),
            "name": wf.name,
            "status": wf.status,
            "created_at": wf.created_at.isoformat(),
            "steps_total": total,
            "steps_done": done,
        })

    status_counts = (
        Workflow.objects.values("status")
        .annotate(count=Count("id"))
    )
    stats = {"total": 0, "pending": 0, "running": 0, "completed": 0, "failed": 0}
    for row in status_counts:
        stats[row["status"]] = row["count"]
        stats["total"] += row["count"]

    return JsonResponse({"workflows": wf_list, "stats": stats})


def workflow_detail_api(request, workflow_id):
    wf = get_object_or_404(Workflow, id=workflow_id)
    steps = wf.steps.prefetch_related("dependencies").order_by("created_at")
    steps_list = [
        {
            "id": str(s.id),
            "step_key": s.step_key,
            "status": s.status,
            "task_type": s.task_type,
            "params": s.params,
            "depends_on": [d.step_key for d in s.dependencies.all()],
            "email_job": {
                "id": str(s.email_job.id),
                "status": s.email_job.status,
                "attempts": s.email_job.attempts,
            } if s.email_job else None,
        }
        for s in steps
    ]
    return JsonResponse({
        "id": str(wf.id),
        "name": wf.name,
        "status": wf.status,
        "created_at": wf.created_at.isoformat(),
        "updated_at": wf.updated_at.isoformat(),
        "steps": steps_list,
    })