import unittest
import os
import json
import pandas as pd
from app import app

class TestSSQSaveAPI(unittest.TestCase):
    def setUp(self):
        # Configure Flask test client
        self.app = app.test_client()
        self.app.testing = True
        self.test_filename = "ssq_results.csv"
        
        # Clean up existing test CSV if it exists
        if os.path.isfile(self.test_filename):
            os.remove(self.test_filename)

    def tearDown(self):
        # Clean up CSV after tests
        if os.path.isfile(self.test_filename):
            os.remove(self.test_filename)

    def test_save_api_local(self):
        # Mock payload
        payload = {
            "Subject_ID": "TEST_SUBJECT_999",
            "Date": "2026-06-09 12:00:00"
        }
        
        # Populate dummy values for all 64 questions
        for phase in [1, 3, 5, 7]:
            for q in range(1, 17):
                payload[f"Phase_{phase}_{q}"] = (phase + q) % 4

        # Trigger POST request
        response = self.app.post('/api/save', 
                                 data=json.dumps(payload),
                                 content_type='application/json')
        
        # Assert API response
        self.assertEqual(response.status_code, 200)
        res_data = json.loads(response.data.decode('utf-8'))
        self.assertEqual(res_data["status"], "success")
        self.assertEqual(res_data["destination"], "local_csv")
        
        # Assert CSV file exists
        self.assertTrue(os.path.isfile(self.test_filename))
        
        # Read CSV and verify contents
        df = pd.read_csv(self.test_filename)
        self.assertEqual(len(df), 1)
        self.assertEqual(df.iloc[0]["Subject_ID"], "TEST_SUBJECT_999")
        self.assertEqual(df.iloc[0]["Date"], "2026-06-09 12:00:00")
        
        # Verify columns count: 1 + 1 + 64 = 66
        self.assertEqual(len(df.columns), 66)
        
        # Verify value mapping
        self.assertEqual(df.iloc[0]["Phase_1_1"], 2) # (1 + 1) % 4 = 2
        self.assertEqual(df.iloc[0]["Phase_7_16"], 3) # (7 + 16) % 4 = 23 % 4 = 3

    def test_index_page(self):
        # Verify index page load
        response = self.app.get('/')
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"VR Sickness Evaluation", response.data)

if __name__ == '__main__':
    unittest.main()

