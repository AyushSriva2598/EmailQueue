# workflows/tests/test_dag_validator.py — SOLUTION

import pytest
from workflows.services.dag_validator import validate_dag, DAGValidationError


def make_dag(*steps):
    return {"steps": [{"step_key": k, "depends_on": d} for k, d in steps]}


def test_valid_dag_passes():
    dag = make_dag(
        ("a", []),
        ("b", ["a"]),
        ("c", ["a", "b"]),
    )
    validate_dag(dag)  # no assertion needed — test fails automatically if this raises


def test_linear_chain_passes():
    dag = make_dag(("a", []), ("b", ["a"]), ("c", ["b"]))
    validate_dag(dag)


def test_dangling_ref_raises():
    dag = make_dag(("a", ["ghost"]))

    with pytest.raises(DAGValidationError) as exc_info:
        validate_dag(dag)

    assert "ghost" in str(exc_info.value)


def test_self_dependency_raises():
    dag = make_dag(("a", ["a"]))

    with pytest.raises(DAGValidationError):
        validate_dag(dag)


def test_two_node_cycle_raises():
    dag = make_dag(("a", ["b"]), ("b", ["a"]))

    with pytest.raises(DAGValidationError):
        validate_dag(dag)


def test_longer_cycle_raises():
    dag = make_dag(
        ("a", ["c"]),
        ("b", []),
        ("c", ["b", "a"]),
        ("d", ["b"]),
    )

    with pytest.raises(DAGValidationError):
        validate_dag(dag)


def test_diamond_shape_is_not_a_false_cycle():
    dag = make_dag(
        ("a", []),
        ("b", ["a"]),
        ("c", ["a"]),
        ("d", ["b", "c"]),
    )

    validate_dag(dag)