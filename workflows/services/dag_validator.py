# Note to self - This services re checks DAG validity because if called from API, management command or script... 
# Then serializer may not necessarily run to validate... So a redunant callable function

class DAGValidationError(Exception):
    pass


def validate_dag(dag_definition: dict) -> None:
    steps = dag_definition["steps"]

    graph = {step["step_key"]: step["depends_on"] for step in steps}

    for step_key, deps in graph.items():
        for dep in deps:
            if dep not in graph:
                raise DAGValidationError(f"'{step_key}' depends on unknown step '{dep}'")

    _check_for_cycles(graph)


def _check_for_cycles(graph: dict) -> None:
    WHITE, GRAY, BLACK = 0, 1, 2
    color = {key: WHITE for key in graph}

    def visit(node):
        color[node] = GRAY

        for dep in graph[node]:
            if color[dep] == GRAY:
                raise DAGValidationError(f"cycle detected involving '{node}' and '{dep}'")
            if color[dep] == WHITE:
                visit(dep)

        color[node] = BLACK

    for node in graph:
        if color[node] == WHITE:
            visit(node)