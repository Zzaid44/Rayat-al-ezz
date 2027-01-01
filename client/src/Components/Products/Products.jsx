import { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useData } from "../../Hooks/useData";
import { send } from "../../api";
export default function Products({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [categories] = useData("/categories");
  const [data, , state] = useData(
    id
      ? "/product/" + id
      : "/products?category=" +
          category +
          "&search=" +
          encodeURIComponent(search.trim()),
  );
  async function add(productId) {
    if (!user) return navigate("/login");
    await send("post", "/cart", { productId, quantity: 1 }, "Added to cart");
  }
  return (
    <>
      <h1>{id ? "Service details" : "Cleaning services"}</h1>
      {!id && (
        <div className="row">
          <input
            aria-label="Search"
            placeholder="Search services"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Category"
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="grid">
        {state ||
          (!id && !data.length
            ? "No matching services"
            : (id ? [data] : data).map(({ _id, live: s }) => (
                <article key={_id}>
                  <small>
                    {s.kind === "monthly"
                      ? "Monthly plan"
                      : s.kind === "visit"
                        ? "Single visit"
                        : "One-time extra"}
                  </small>
                  <h2>
                    <Link to={"/products/" + _id}>{s.name}</Link>
                  </h2>
                  <p>{s.description}</p>
                  {id && <p>Limit per booking · {s.stock}</p>}
                  <div className="row">
                    <strong>{s.price.toFixed(2)} JD</strong>
                    <button
                      className="primary"
                      disabled={!s.stock}
                      onClick={() => add(_id)}
                    >
                      {s.stock ? "Add to cart" : "Unavailable"}
                    </button>
                  </div>
                </article>
              )))}
      </div>
      {id && <Link to="/products">All services</Link>}
    </>
  );
}
