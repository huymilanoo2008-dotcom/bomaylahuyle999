import os
import unittest
from datetime import datetime
import server

class TestXSMBBackend(unittest.TestCase):
    
    def setUp(self):
        # Ensure data dir exists and load cache
        if not os.path.exists("data"):
            os.makedirs("data")
        server.download_historical_data()
        server.load_data()

    def test_cache_loaded(self):
        self.assertGreater(len(server.results_cache), 0, "Results cache should not be empty")
        latest = server.results_cache[-1]
        self.assertIn('date', latest, "Row should contain date")
        self.assertIn('special', latest, "Row should contain special prize")
        self.assertEqual(len(latest['special']), 5, "Special prize should be a 5-digit number string")

    def test_loto_extraction(self):
        row = server.results_cache[-1]
        lotos = server.extract_loto_numbers(row)
        self.assertEqual(len(lotos), 27, "A daily draw must have exactly 27 loto numbers")
        for l in lotos:
            self.assertEqual(len(l), 2, "Loto numbers must be 2 digits")
            self.assertTrue(l.isdigit(), "Loto numbers must be numeric")

    def test_scraping_historical_date(self):
        # Scraping result of a historical date: 2026-06-07 (yesterday)
        test_date = datetime.strptime("2026-06-07", "%Y-%m-%d").date()
        row = server.scrape_date(test_date)
        
        self.assertIsNotNone(row, "Scraped row should not be None for a valid date")
        self.assertEqual(row['date'], "2026-06-07")
        self.assertEqual(len(row['special']), 5)
        self.assertEqual(len(row['prize7_4']), 2)

    def test_prediction_engine(self):
        # Mock a request context or call backend prediction engine
        # We will check if the calculations generate 5 lotos and 3 specials
        # Using default equal weights of 0.25
        # We mock Flask's test client
        with server.app.test_client() as client:
            response = client.get('/api/predict?w_gan=0.25&w_hot=0.25&w_day=0.25&w_transition=0.25')
            self.assertEqual(response.status_code, 200)
            data = response.get_json()
            
            self.assertIn('predictions', data)
            self.assertIn('bridges', data)
            
            loto_preds = data['predictions']['loto']
            spec_preds = data['predictions']['special']
            
            self.assertEqual(len(loto_preds), 5, "Should return top 5 loto predictions")
            self.assertEqual(len(spec_preds), 3, "Should return top 3 special prize predictions")
            
            for item in loto_preds:
                self.assertIn('number', item)
                self.assertIn('confidence', item)
                self.assertIn('explanation', item)
                self.assertTrue(60 <= item['confidence'] <= 90)

    def test_dream_dictionary(self):
        with server.app.test_client() as client:
            response = client.get('/api/dream?q=rắn')
            self.assertEqual(response.status_code, 200)
            data = response.get_json()
            self.assertGreater(len(data), 0, "Searching for 'rắn' should yield results")
            self.assertEqual(data[0]['keywords'][0], "rắn")
            self.assertIn(32, data[0]['numbers'])

if __name__ == '__main__':
    unittest.main()
