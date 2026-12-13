import { useEffect, useState } from "react";

const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Something went wrong.");
  return body;
}

async function fetchWithRetry(url, options, maxAttempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fetchJson(url, options);
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => window.setTimeout(resolve, 500));
      }
    }
  }
  throw lastError;
}

function money(cents) {
  return currency.format(cents / 100);
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [cart, setCart] = useState({});
  const [order, setOrder] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchJson(`${apiUrl}/products`),
      fetchWithRetry(`${apiUrl}/recommendations`).catch(() => []),
    ])
      .then(([catalog, picks]) => {
        if (!active) return;
        setProducts(catalog);
        setRecommendations(picks);
      })
      .catch((error) => active && setMessage(error.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!order || order.status !== "pending") return undefined;
    const timer = window.setInterval(async () => {
      try {
        const latest = await fetchJson(`${apiUrl}/orders/${order.id}`);
        setOrder(latest);
      } catch {
        // Keep the accepted order visible if a status poll briefly fails.
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [order]);

  function addToCart(product) {
    if ((cart[product.id]?.quantity ?? 0) >= 20) {
      setMessage("The maximum quantity per item is 20.");
      return;
    }
    setCart((current) => ({
      ...current,
      [product.id]: { product, quantity: (current[product.id]?.quantity ?? 0) + 1 },
    }));
    setMessage(`${product.name} added to your bag.`);
  }

  function changeQuantity(productId, delta) {
    setCart((current) => {
      const next = { ...current };
      const quantity = (next[productId]?.quantity ?? 0) + delta;
      if (quantity > 20) return current;
      if (quantity <= 0) delete next[productId];
      else next[productId] = { ...next[productId], quantity };
      return next;
    });
  }

  async function submitOrder(event) {
    event.preventDefault();
    setMessage("");
    try {
      const created = await fetchJson(`${apiUrl}/orders`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: Object.entries(cart).map(([productId, item]) => ({
            productId,
            quantity: item.quantity,
          })),
        }),
      });
      setOrder(created);
      setCart({});
      setMessage("Your order is in. We’re preparing it now.");
    } catch (error) {
      setMessage(error.message);
    }
  }

  const cartItems = Object.values(cart);
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const total = cartItems.reduce(
    (sum, item) => sum + item.product.priceCents * item.quantity,
    0,
  );

  return (
    <div className="storefront">
      <header className="topbar">
        <a className="wordmark" href="#home" aria-label="Field Goods home">
          <span className="wordmark-mark">FG</span> FIELD GOODS
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#shop">Shop all</a>
          <a href="#recommendations">Picked for you</a>
        </nav>
        <a className="bag-link" href="#bag" aria-label={`Shopping bag, ${itemCount} items`}>
          BAG <span>{String(itemCount).padStart(2, "0")}</span>
        </a>
      </header>

      <main id="home">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">OBJECTS FOR OUT THERE</p>
            <h1 id="hero-title">Take the<br />long way.</h1>
            <p className="hero-description">
              Thoughtful gear for slow mornings, open roads, and the miles in between.
            </p>
            <a className="primary-link" href="#shop">Explore the collection <span>↘</span></a>
            <div className="hero-index"><span>01</span> / EVERYDAY FIELD KIT</div>
          </div>
          <div className="hero-image" role="img" aria-label="Hiker walking through an open mountain landscape">
            <div className="image-caption"><span>MADE TO GO FURTHER</span><span>EST. 2024</span></div>
          </div>
        </section>

        <section className="shop-section" id="shop" aria-labelledby="shop-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">THE FIELD EDIT / 04 PIECES</p>
              <h2 id="shop-title">Good things, well made.</h2>
            </div>
            <span className="section-note">Built for everyday departures.</span>
          </div>
          {loading ? <p className="status-line">Loading the collection…</p> : null}
          {!loading && products.length === 0 ? (
            <p className="status-line">{message || "The collection is unavailable right now."}</p>
          ) : null}
          <div className="product-grid">
            {products.map((product, index) => (
              <article className="product" key={product.id}>
                <div className={`product-image product-image-${index % 4}`}>
                  <img src={product.image} alt={product.name} loading="lazy" />
                  <button className="add-button" onClick={() => addToCart(product)} aria-label={`Add ${product.name} to bag`}>
                    <span aria-hidden="true">+</span>
                  </button>
                </div>
                <div className="product-meta">
                  <div><h3>{product.name}</h3><span>{product.category}</span></div>
                  <p>{money(product.priceCents)}</p>
                </div>
                <p className="product-description">{product.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="recommendation-section" id="recommendations" aria-labelledby="recommendation-title">
          <div className="recommendation-copy">
            <p className="eyebrow">A LITTLE NUDGE</p>
            <h2 id="recommendation-title">The trail says<br />you might like…</h2>
            <p>Picked by our tiny in-house model from the things we make.</p>
          </div>
          <div className="recommendation-list">
            {recommendations.length ? recommendations.slice(0, 2).map((product) => (
              <article className="recommendation-item" key={product.id}>
                <img src={product.image} alt="" loading="lazy" />
                <div><h3>{product.name}</h3><p>{money(product.priceCents)}</p></div>
                <button className="text-button" onClick={() => addToCart(product)}>Add <span aria-hidden="true">+</span></button>
              </article>
            )) : <p className="muted-note">A fresh pick will appear when the model service is online.</p>}
          </div>
        </section>

        <section className="checkout-section" id="bag" aria-labelledby="bag-title">
          <div className="checkout-heading">
            <div><p className="eyebrow">YOUR FIELD KIT</p><h2 id="bag-title">The bag.</h2></div>
            <span>{itemCount} {itemCount === 1 ? "item" : "items"}</span>
          </div>
          {cartItems.length ? (
            <form className="cart-content" onSubmit={submitOrder}>
              <div className="cart-items">
                {cartItems.map(({ product, quantity }) => (
                  <div className="cart-row" key={product.id}>
                    <img src={product.image} alt="" />
                    <div className="cart-name"><strong>{product.name}</strong><span>{money(product.priceCents)}</span></div>
                    <div className="quantity-control" aria-label={`${product.name} quantity`}>
                      <button type="button" onClick={() => changeQuantity(product.id, -1)} aria-label={`Remove one ${product.name}`}>−</button>
                      <span>{quantity}</span>
                      <button type="button" onClick={() => changeQuantity(product.id, 1)} aria-label={`Add one ${product.name}`}>+</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="cart-total"><span>Subtotal</span><strong>{money(total)}</strong></div>
              <button className="checkout-button" type="submit">Place mock order <span>↗</span></button>
            </form>
          ) : <p className="empty-bag">Your bag is ready for the good stuff.</p>}
          {order ? <p className="order-status">Order {order.id.slice(0, 8)} · <strong>{order.status}</strong></p> : null}
          {message ? <p className="notice" role="status">{message}</p> : null}
        </section>
      </main>

      <footer className="footer">
        <a className="wordmark" href="#home"><span className="wordmark-mark">FG</span> FIELD GOODS</a>
        <span>Good gear. Better days outside.</span>
        <a href="#home">Back to top ↑</a>
      </footer>
    </div>
  );
}