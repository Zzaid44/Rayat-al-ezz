import { Link } from "react-router-dom";
import { useData } from "../../Hooks/useData";
export default function Home({ user }) {
  const [reviews, , state] = useData("/feedback");
  return (
    <>
      <section className="hero">
        <div>
          <b>RAYAT AL EZZ · CLEANING SERVICES</b>
          <h1>
            {user ? "Welcome, " + user.name : "A clean home, on your schedule."}
          </h1>
          <p>
            Book a single visit for your home or a month of care for your
            building. Choose extras and check the price before you book.
          </p>
          <Link className="primary" to="/products">
            Browse services →
          </Link>
        </div>
        <aside>
          <b>Monthly building care</b>
          <h2>4 visits per month</h2>Stairs, elevators and shared entrances.
          <hr />
          Add a car wash, yard or roof cleaning for a separate fee.
        </aside>
      </section>
      <h2>How it works</h2>
      <div className="grid">
        {[
          "Choose a cleaning service",
          "Add optional extras",
          "Pick your starting date",
        ].map((s, i) => (
          <article key={s}>
            <strong>0{i + 1}</strong> {s}
          </article>
        ))}
      </div>
      <h2>Customer feedback</h2>
      <div className="grid">
        {state ||
          (!reviews.length ? (
            <Link to="/contact">Be the first to leave feedback</Link>
          ) : (
            reviews.map((r) => (
              <article key={r._id}>
                <p>{r.message}</p>
                <b>{r.name}</b>
              </article>
            ))
          ))}
      </div>
    </>
  );
}
