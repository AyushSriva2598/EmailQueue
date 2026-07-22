from rest_framework import serializers
from .models import Workflow


class WorkflowStepInputSerializer(serializers.Serializer):
    step_key = serializers.CharField(max_length=255)

    depends_on = serializers.ListField(
        child=serializers.CharField(), required=False, default=list
    )

    task_type = serializers.CharField()
    params = serializers.DictField(required=False, default=dict)


class WorkflowSubmitSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=255)

    steps = WorkflowStepInputSerializer(many=True)

    def validate_steps(self, steps):
        if not steps:
            raise serializers.ValidationError("A workflow must have at least one step")

        keys = [s["step_key"] for s in steps]

        if len(keys) != len(set(keys)):
            raise serializers.ValidationError("duplicate step_key values in DAG")

        key_set = set(keys)
        for step in steps:
            for dep in step["depends_on"]:
                if dep not in key_set:
                    raise serializers.ValidationError(
                        f"step '{step['step_key']}' depends on unknown step '{dep}'"
                    )

        return steps

    def create(self, validated_data):
        return Workflow.objects.create(
            name=validated_data["name"],
            dag_definition={"steps": validated_data["steps"]},
        )