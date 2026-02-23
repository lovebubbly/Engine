from fastapi.testclient import TestClient
from api.main import app

# ---------------------------------------------------------
# Mocking for E2E testing without real API keys
# ---------------------------------------------------------
# We will mock Supabase client and Gemini API to verify the flow

class MockSupabaseTable:
    def __init__(self, table_name):
        self.table_name = table_name
        self.data = []
        self.id_counter = 1

    def insert(self, record):
        class InsertExecutor:
            def execute(inner_self):
                record["id"] = f"mock-uuid-{self.id_counter}"
                self.id_counter += 1
                self.data.append(record)
                return type('obj', (object,), {'data': [record]})
        return InsertExecutor()

    def update(self, record):
        class UpdateBuilder:
            def __init__(inner_self):
                inner_self.filters = {}

            def eq(inner_self, key, value):
                inner_self.filters[key] = value
                return inner_self

            def execute(inner_self):
                for row in self.data:
                    matched = all(row.get(k) == v for k, v in inner_self.filters.items())
                    if matched:
                        row.update(record)
                return type('obj', (object,), {'data': self.data})
        return UpdateBuilder()

    def select(self, *_args, **_kwargs):
        class SelectBuilder:
            def __init__(inner_self):
                inner_self.filters = {}
                inner_self._limit = None

            def eq(inner_self, key, value):
                inner_self.filters[key] = value
                return inner_self

            def order(inner_self, *_args, **_kwargs):
                return inner_self

            def limit(inner_self, value):
                inner_self._limit = value
                return inner_self

            def execute(inner_self):
                rows = [
                    row for row in self.data
                    if all(row.get(k) == v for k, v in inner_self.filters.items())
                ]
                if inner_self._limit is not None:
                    rows = rows[:inner_self._limit]
                return type('obj', (object,), {'data': rows, 'count': len(rows)})

        return SelectBuilder()

class MockSupabaseClient:
    def __init__(self):
        self.tables = {}
    
    def table(self, table_name):
        if table_name not in self.tables:
            self.tables[table_name] = MockSupabaseTable(table_name)
        return self.tables[table_name]

mock_db = MockSupabaseClient()

# Patch get_supabase in capture.py
import api.routes.capture as capture_route
capture_route.get_supabase = lambda: mock_db

# Patch Gemini (google-genai)
class MockGenAIResponse:
    text = '{"title": "테스트 아이디어", "tags": ["tech", "productivity"], "summary": "이것은 요약입니다."}'

class MockGenAIModels:
    def generate_content(self, **kwargs):
        print("[Mock] Gemini API called with prompt.")
        return MockGenAIResponse()

class MockGenAIClient:
    def __init__(self, *args, **kwargs):
        self.models = MockGenAIModels()

capture_route.genai.Client = MockGenAIClient

# ---------------------------------------------------------
# Running Test
# ---------------------------------------------------------
print("--- [E2E Test Start] ---")
client = TestClient(app)

print("\n[Client] Sending POST request to /api/capture...")
response = client.post(
    "/api/capture",
    json={"user_id": "test-user-123", "raw_input": "AI로 코딩해주는 사이드 프로젝트"}
)

print(f"[Client] Response Status: {response.status_code}")
print(f"[Client] Response JSON: {response.json()}")

# We need to wait a little bit to allow BackgroundTasks to run in TestClient
# FastAPI TestClient actually runs background tasks synchronously after returning response.

print("\n--- [Checking Supabase DB State] ---")
ideas_table = mock_db.tables.get("ideas")
if ideas_table and ideas_table.data:
    row = ideas_table.data[0]
    print("Row ID:", row.get("id"))
    print("Raw Input:", row.get("raw_input"))
    print("Is Promoted:", row.get("is_promoted"))
    print("Title (from Gemini):", row.get("title"))
    print("Tags (from Gemini):", row.get("tags"))
    print("Summary (from Gemini):", row.get("enhanced_content", {}).get("summary"))
else:
    print("No data in mock DB.")

print("\n--- [E2E Test Complete] ---")
