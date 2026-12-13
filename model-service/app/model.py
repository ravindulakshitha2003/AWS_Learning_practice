def rank_products(products: list[dict[str, str | int]]) -> list[dict[str, str | int]]:
    """Rank camp and carry products with a deterministic baseline model."""
    category_scores = {"camp": 3, "carry": 2}
    ranked = sorted(
        products,
        key=lambda product: category_scores.get(str(product.get("category")), 0),
        reverse=True,
    )[:3]
    return [
        {"id": str(product["id"]), "score": category_scores.get(str(product.get("category")), 0)}
        for product in ranked
    ]