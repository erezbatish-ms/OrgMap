import pytest


@pytest.fixture
def sample_employees():
    return [
        {"id": "1", "name": "Jane Smith", "title": "CEO", "department": "Executive"},
        {"id": "2", "name": "John Doe", "title": "VP Engineering", "department": "Engineering"},
        {"id": "3", "name": "Alice Brown", "title": "Director of Marketing", "department": "Marketing"},
        {"id": "4", "name": "Bob Wilson", "title": "Senior Engineer", "department": "Engineering"},
        {"id": "5", "name": "Carol Davis", "title": "Marketing Manager", "department": "Marketing"},
    ]
