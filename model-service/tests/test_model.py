import unittest

from app.model import rank_products


class RecommendationModelTests(unittest.TestCase):
    def test_ranks_supported_categories_and_limits_results(self):
        products = [
            {"id": "other", "category": "other"},
            {"id": "camp-a", "category": "camp"},
            {"id": "carry", "category": "carry"},
            {"id": "camp-b", "category": "camp"},
        ]

        self.assertEqual(
            rank_products(products),
            [
                {"id": "camp-a", "score": 3},
                {"id": "camp-b", "score": 3},
                {"id": "carry", "score": 2},
            ],
        )


if __name__ == "__main__":
    unittest.main()