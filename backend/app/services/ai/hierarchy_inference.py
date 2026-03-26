import json
import logging
import re

from openai import AsyncAzureOpenAI

from app.config import settings

logger = logging.getLogger(__name__)

HIERARCHY_PROMPT = """You are an organizational structure expert. Given a list of employees with their names and job titles from {company_name}, infer the most likely reporting hierarchy.

Rules:
1. Determine seniority level for each person: c_suite, vp, director, manager, senior, mid, junior
2. Group people by department when possible
3. Infer reporting relationships (who reports to whom)
4. Assign confidence scores (0.0-1.0) based on how certain you are
5. C-Suite reports to no one (they are root nodes)
6. If unsure about a relationship, still make your best guess with a lower confidence score

Employees:
{employees_json}

Return a JSON array of relationships. Each object must have:
- "employee_id": the id of the employee
- "manager_id": the id of their manager (null for CEO/top-level)
- "seniority_level": one of c_suite, vp, director, manager, senior, mid, junior
- "type": "direct" or "dotted_line"
- "confidence": float 0.0-1.0

Return ONLY the JSON array, no other text."""


async def infer_hierarchy(
    company_name: str, employees: list[dict]
) -> list[dict]:
    """Use Azure OpenAI to infer organizational hierarchy from employee data."""
    if not settings.azure_openai_endpoint or not settings.azure_openai_api_key:
        logger.warning("Azure OpenAI not configured, using rule-based inference")
        return _rule_based_inference(employees)

    try:
        client = AsyncAzureOpenAI(
            azure_endpoint=settings.azure_openai_endpoint,
            api_key=settings.azure_openai_api_key,
            api_version=settings.azure_openai_api_version,
        )

        employees_json = json.dumps(employees, indent=2)
        prompt = HIERARCHY_PROMPT.format(
            company_name=company_name,
            employees_json=employees_json,
        )

        response = await client.chat.completions.create(
            model=settings.azure_openai_deployment,
            messages=[
                {"role": "system", "content": "You are an expert at analyzing organizational structures. You always respond with valid JSON."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.3,
            max_tokens=4000,
            response_format={"type": "json_object"},
        )

        content = response.choices[0].message.content
        if content:
            result = json.loads(content)
            # Handle both direct array and wrapped object
            if isinstance(result, list):
                return result
            if isinstance(result, dict) and "relationships" in result:
                return result["relationships"]

        logger.warning("Empty response from Azure OpenAI, using rule-based inference")
        return _rule_based_inference(employees)

    except Exception as e:
        logger.error(f"Azure OpenAI error: {e}", exc_info=True)
        return _rule_based_inference(employees)


def _rule_based_inference(employees: list[dict]) -> list[dict]:
    """Fallback rule-based hierarchy inference from job titles."""
    seniority_keywords = {
        "c_suite": ["ceo", "cto", "cfo", "coo", "cmo", "cpo", "chief", "founder", "president"],
        "vp": ["vp", "vice president", "svp", "evp"],
        "director": ["director", "head of"],
        "manager": ["manager", "lead", "team lead"],
        "senior": ["senior", "sr.", "sr ", "principal", "staff"],
        "mid": ["associate", "analyst", "specialist", "engineer", "developer"],
        "junior": ["junior", "jr.", "jr ", "intern", "entry", "assistant"],
    }

    # Assign seniority levels
    for emp in employees:
        title = (emp.get("title") or "").lower()
        emp["seniority_level"] = "mid"  # default
        for level, keywords in seniority_keywords.items():
            if any(re.search(r"\b" + re.escape(kw) + r"\b", title) for kw in keywords):
                emp["seniority_level"] = level
                break

    # Sort by seniority
    seniority_order = ["c_suite", "vp", "director", "manager", "senior", "mid", "junior"]
    sorted_emps = sorted(
        employees,
        key=lambda e: seniority_order.index(e.get("seniority_level", "mid")),
    )

    relationships = []
    for i, emp in enumerate(sorted_emps):
        manager_id = None
        confidence = 0.3  # Low confidence for rule-based

        if i > 0:
            # Find the nearest higher-ranked person as manager
            emp_level = seniority_order.index(emp.get("seniority_level", "mid"))
            for j in range(i - 1, -1, -1):
                mgr_level = seniority_order.index(sorted_emps[j].get("seniority_level", "mid"))
                if mgr_level < emp_level:
                    manager_id = sorted_emps[j]["id"]
                    confidence = 0.4
                    break
            if manager_id is None and i > 0:
                manager_id = sorted_emps[0]["id"]  # Default to top person
                confidence = 0.2

        relationships.append({
            "employee_id": emp["id"],
            "manager_id": manager_id,
            "seniority_level": emp.get("seniority_level", "mid"),
            "type": "direct",
            "confidence": confidence,
        })

    return relationships
