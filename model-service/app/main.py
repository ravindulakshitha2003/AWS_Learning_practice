from fastapi import FastAPI
from pydantic import BaseModel
from .model import rank_products

app = FastAPI(title="Simple Product Model")


class Product(BaseModel):
    id: str
    name: str
    category: str
    description: str
    priceCents: int
    image: str


class RecommendationRequest(BaseModel):
    products: list[Product]


@app.get("/health")
def health() -> dict[str, str]:
    """Expose a lightweight container health endpoint."""
    return {"status": "ok"}


@app.post("/recommendations")
def recommend(request: RecommendationRequest) -> dict[str, list[dict[str, int | str]]]:
    """Return the highest-scoring catalog items as recommendations."""
    products = [product.model_dump() for product in request.products]
    return {"recommendations": rank_products(products)}