import { useData } from "../Hooks/useData";
import { send } from "../api";
export default function Bookings({ team = false, users = [], admin = false }) {
  const [orders, reload, state] = useData(
    team ? "/bookings?team=yes" : "/bookings",
  );
  async function update(order, status, employee) {
    if (
      await send(
        "patch",
        "/bookings/" + order._id,
        { status, employee },
        "Booking updated",
      )
    )
      reload();
  }
  return (
    <>
      <h2>{team ? "Team bookings" : "My bookings"}</h2>
      {state ||
        (!orders.length
          ? "No bookings yet"
          : orders.map((o) => (
              <article key={o._id}>
                <small>{o.status}</small>
                <h3>
                  {o.user?.name} · {o.date} {o.end && " to " + o.end}
                </h3>
                <p>{o.address}</p>
                {o.items.map((i) => (
                  <div key={i._id}>
                    {i.quantity} × {i.name} · {i.price} JD
                  </div>
                ))}
                <b>Total · {o.total.toFixed(2)} JD</b>
                <div className="row">
                  {admin && o.status === "pending" && (
                    <form
                      className="row"
                      onSubmit={(e) => {
                        e.preventDefault();
                        update(
                          o,
                          "confirmed",
                          e.target.elements.employee.value,
                        );
                      }}
                    >
                      <select name="employee" aria-label="Assign employee">
                        <option value="">No assignment</option>
                        {users
                          .filter((u) => u.active && u.role === "employee")
                          .map((u) => (
                            <option key={u._id} value={u._id}>
                              {u.name}
                            </option>
                          ))}
                      </select>
                      <button>Confirm</button>
                    </form>
                  )}
                  {o.status === "pending" && (!team || admin) && (
                    <button onClick={() => update(o, "cancelled")}>
                      Cancel
                    </button>
                  )}
                  {team && o.status === "confirmed" && (
                    <button onClick={() => update(o, "completed")}>
                      Mark complete
                    </button>
                  )}
                </div>
              </article>
            )))}
    </>
  );
}
