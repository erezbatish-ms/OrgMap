from app.services.ai.hierarchy_inference import _rule_based_inference


def test_rule_based_inference_assigns_seniority(sample_employees):
    result = _rule_based_inference(sample_employees)

    # Find CEO relationship
    ceo_rel = next(r for r in result if r["employee_id"] == "1")
    assert ceo_rel["seniority_level"] == "c_suite"
    assert ceo_rel["manager_id"] is None

    # VP should report to CEO
    vp_rel = next(r for r in result if r["employee_id"] == "2")
    assert vp_rel["seniority_level"] == "vp"
    assert vp_rel["manager_id"] == "1"


def test_rule_based_inference_returns_all_employees(sample_employees):
    result = _rule_based_inference(sample_employees)
    assert len(result) == len(sample_employees)
    assert all("employee_id" in r for r in result)
    assert all("confidence" in r for r in result)
