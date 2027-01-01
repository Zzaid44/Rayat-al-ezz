import { useState } from "react";
import { useData } from "../../Hooks/useData";
import { send } from "../../api";
import { Fields, Submit } from "../Shared/Fields";
import Bookings from "../Bookings";

function ServiceForm({ categories, admin, edit, save, cancel }) {
  const s = edit?.proposal || edit?.live || {};
  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    data.price = Number(data.price);
    data.stock = Number(data.stock);
    if (
      await save(
        edit ? "put" : "post",
        edit ? "/product/" + edit._id : "/product",
        data,
      )
    ) {
      form.reset();
      cancel();
    }
  }
  return (
    <form onSubmit={submit} className="panel">
      <h2>{edit ? "Edit" : "New"} service</h2>
      <Fields
        fields={[
          ["name", "Service name", "text", s.name],
          ["description", "Description", "textarea", s.description],
          ["price", "Price in JD", "number", s.price],
          ["stock", "Limit (0 = unavailable)", "number", s.stock ?? 1],
          [
            "kind",
            "Type",
            "",
            s.kind,
            [
              ["monthly", "Monthly"],
              ["visit", "Single visit"],
              ["extra", "Extra"],
            ],
          ],
          [
            "catId",
            "Category",
            "",
            s.catId,
            categories.map((c) => [c._id, c.name]),
          ],
        ]}
      />
      <Submit>{admin ? "Publish" : "Send for approval"}</Submit>
      {edit && (
        <button type="button" onClick={cancel}>
          Cancel edit
        </button>
      )}
    </form>
  );
}
export default function Dashboard({ user }) {
  const admin = user.role === "admin";
  const [products, refresh, state] = useData("/management");
  const [categories, refreshCategories] = useData("/categories");
  const [users, refreshUsers, userState] = useData(
    admin ? "/users" : "/categories",
  );
  const [messages, refreshMessages, messageState] = useData(
    admin ? "/messages" : "/categories",
  );
  const tabs = admin
    ? ["Services", "Categories", "Users", "Messages", "Bookings"]
    : ["Services", "Bookings"];
  const [tab, setTab] = useState("Services");
  const [edit, setEdit] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  async function save(method, path, data) {
    if (method === "delete" && !confirm("Delete this record?")) return;
    if (await send(method, path, data, "Saved")) {
      refresh();
      refreshCategories();
      if (admin) {
        refreshUsers();
        refreshMessages();
      }
      return true;
    }
  }
  function review(path) {
    return ["approved", "rejected"].map((status, i) => (
      <button key={status} onClick={() => save("patch", path, { status })}>
        {i ? "Reject" : "Approve"}
      </button>
    ));
  }
  const groups = {
    Services: products,
    Categories: categories,
    Users: users,
    Messages: messages,
  };
  const rows = (groups[tab] || []).filter(
    (r) =>
      (!filter || r.status === filter || r.role === filter) &&
      [r.live?.name, r.proposal?.name, r.name, r.email, r.message].some((v) =>
        v?.toLowerCase().includes(search.toLowerCase()),
      ),
  );
  return (
    <>
      <h1>{admin ? "Admin" : "Employee"} dashboard</h1>
      <section className="dash">
        <aside>
          {tabs.map((t) => (
            <button
              key={t}
              className={t === tab ? "primary" : ""}
              onClick={() => {
                setTab(t);
                setSearch("");
                setFilter("");
                setEdit(null);
              }}
            >
              {t}
            </button>
          ))}
        </aside>
        <div>
          {tab === "Bookings" ? (
            <Bookings team admin={admin} users={users} />
          ) : (
            <>
              {tab === "Services" && (
                <ServiceForm
                  key={edit?._id || "new"}
                  categories={categories}
                  edit={edit}
                  admin={admin}
                  save={save}
                  cancel={() => setEdit(null)}
                />
              )}
              {tab === "Categories" && (
                <form
                  className="panel"
                  key={edit?._id || "new"}
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.target;
                    if (
                      await save(
                        edit ? "put" : "post",
                        edit ? "/category/" + edit._id : "/category",
                        Object.fromEntries(new FormData(form)),
                      )
                    ) {
                      form.reset();
                      setEdit(null);
                    }
                  }}
                >
                  <Fields
                    fields={[["name", "Category name", "text", edit?.name]]}
                  />
                  <Submit>{edit ? "Update category" : "Add category"}</Submit>
                  {edit && (
                    <button type="button" onClick={() => setEdit(null)}>
                      Cancel
                    </button>
                  )}
                </form>
              )}
              <h2>{tab}</h2>
              <div className="row">
                <input
                  placeholder={"Search " + tab}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {tab !== "Categories" && (
                  <select
                    aria-label="Filter"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="">All</option>
                    {(tab === "Users"
                      ? ["user", "admin", "employee"]
                      : ["pending", "approved", "rejected"]
                    ).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                )}
              </div>
              {(tab === "Users"
                ? userState
                : tab === "Messages"
                  ? messageState
                  : state) ||
                (!rows.length
                  ? "No matching records"
                  : rows.map((r) => (
                      <article key={r._id}>
                        <small>{r.status || r.role}</small>
                        <h3>{r.name}</h3>
                        {tab === "Services" &&
                          [r.live, r.proposal].map(
                            (s, i) =>
                              s && (
                                <div key={i}>
                                  <b>
                                    {i ? "Proposed" : "Published"} · {s.name} ·{" "}
                                    {s.price} JD
                                  </b>
                                  <p>
                                    {s.description} · {s.kind} · Limit {s.stock}{" "}
                                    ·{" "}
                                    {
                                      categories.find((c) => c._id === s.catId)
                                        ?.name
                                    }
                                  </p>
                                </div>
                              ),
                          )}
                        {r.email && <p>{r.email}</p>}
                        {tab === "Messages" && <p>{r.message}</p>}
                        <div className="row">
                          {r.status === "pending" &&
                            admin &&
                            review(
                              (tab === "Services"
                                ? "/product/"
                                : "/messages/") + r._id,
                            )}
                          {["Services", "Categories"].includes(tab) &&
                            r.status !== "pending" && (
                              <button
                                onClick={() => {
                                  setEdit(r);
                                  window.scrollTo(0, 0);
                                }}
                              >
                                Edit
                              </button>
                            )}
                          {tab === "Users" && r._id !== user._id && (
                            <>
                              <select
                                aria-label="Role"
                                value={r.role}
                                onChange={(e) =>
                                  save("put", "/user/" + r._id, {
                                    role: e.target.value,
                                    active: r.active,
                                  })
                                }
                              >
                                {["user", "employee", "admin"].map((v) => (
                                  <option key={v}>{v}</option>
                                ))}
                              </select>
                              <button
                                onClick={() =>
                                  save("put", "/user/" + r._id, {
                                    role: r.role,
                                    active: !r.active,
                                  })
                                }
                              >
                                {r.active ? "Deactivate" : "Activate"}
                              </button>
                            </>
                          )}
                          {admin &&
                            tab !== "Messages" &&
                            user._id !== r._id && (
                              <button
                                onClick={() =>
                                  save(
                                    "delete",
                                    {
                                      Services: "/product/",
                                      Categories: "/category/",
                                      Users: "/user/",
                                    }[tab] + r._id,
                                  )
                                }
                              >
                                Delete
                              </button>
                            )}
                        </div>
                      </article>
                    )))}
            </>
          )}
        </div>
      </section>
    </>
  );
}
