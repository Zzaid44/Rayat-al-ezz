import { Link, useNavigate } from "react-router-dom";
import { useData } from "../Hooks/useData";
import { send } from "../api";
import { Fields, Submit } from "./Shared/Fields";
export default function Cart() {
  const [cart, reload, state] = useData("/cart");
  const navigate = useNavigate();
  async function change(key, quantity) {
    await send(quantity ? "put" : "delete", "/cart" + (key ? "/" + key : ""), {
      quantity,
    });
    reload();
  }
  async function book(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (
      await send(
        "post",
        "/bookings",
        { ...data, total: cart.total },
        "Booking requested",
      )
    )
      navigate("/bookings");
    else reload();
  }
  if (state) return <p>{state}</p>;
  if (!cart.items.length)
    return (
      <p>
        Your cart is empty. <Link to="/products">Browse services</Link>
      </p>
    );
  return (
    <>
      <h1>Your cart</h1>
      <p>
        One main service per address. Extras apply once. Monthly plans end after
        one month without automatic renewal.
      </p>
      {cart.items.map(({ product, name, price, quantity, kind }) => (
        <article className="row" key={product}>
          <b>{name}</b>
          {kind === "extra" && (
            <button
              disabled={quantity === 1}
              onClick={() => change(product, quantity - 1)}
            >
              −
            </button>
          )}
          {quantity} × {price.toFixed(2)} JD
          {kind === "extra" && (
            <button onClick={() => change(product, quantity + 1)}>+</button>
          )}
          <button onClick={() => change(product)}>Remove</button>
        </article>
      ))}
      <button onClick={() => change()}>Clear cart</button>
      <form onSubmit={book} className="panel narrow">
        <h2>Total · {cart.total.toFixed(2)} JD</h2>
        <Fields
          fields={[
            ["address", "Address (5+ characters)"],
            ["date", "Start date", "date"],
          ]}
        />
        <Submit>Request booking</Submit>
      </form>
    </>
  );
}
