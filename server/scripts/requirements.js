import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";

export async function requirements(t, server, admin, tester, password) {
  const user = tester.token;
  const results = [];
  const root = "http://127.0.0.1:" + server.address().port + "/api";
  async function send(token, method, path, body) {
    const response = await fetch(root + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(body),
    });
    return [response.status, await response.json()];
  }
  async function setup(...args) {
    const [status, data] = await send(...args);
    assert.equal(status, 200, JSON.stringify(data));
    return data;
  }
  // Record which source statements and branch outcomes ran during a request.
  function snapshot() {
    const hits = {};
    for (const file of Object.values(globalThis.__coverage__ || {})) {
      const name = file.path.split(/[\\/]/).pop();
      for (const [id, n] of Object.entries(file.s))
        hits[name + " S" + id + " L" + file.statementMap[id].start.line] = n;
      for (const [id, counts] of Object.entries(file.b))
        counts.forEach(
          (n, i) =>
            (hits[
              name +
                " B" +
                id +
                "." +
                i +
                " L" +
                file.branchMap[id].loc.start.line
            ] = n),
        );
    }
    return hits;
  }
  async function group(title, values, request, verify) {
    const number = results.length + 1;
    const rows = [];
    results.push({ number, title, rows });
    await t.test("R" + number + " " + title, async () => {
      for (const [input, expected] of values) {
        const args = await request(input);
        const before = snapshot();
        const [actual, data] = await send(...args);
        const hits = Object.entries(snapshot())
          .filter(([k, v]) => v > before[k])
          .map(([k]) => k);
        const id = "R" + number + "-" + (rows.length + 1);
        rows.push({ id, input, expected, actual, hits });
        assert.equal(actual, expected, id + " " + data.message);
        if (actual < 300) verify(data, input);
      }
    });
  }
  function bounds(low, mid, high, ok = 200, step = 1) {
    return [
      [mid, ok],
      [low - step, 400],
      [low, ok],
      [high, ok],
      [high + step, 400],
    ];
  }
  const text = (n) => "x".repeat(n);
  let seq = 0;
  const register = (fields) => [
    "",
    "POST",
    "/auth/register",
    {
      name: "Client",
      password,
      confirmPassword: password,
      email: "case" + ++seq + "@example.com",
      ...fields,
    },
  ];
  await group(
    "Register a customer",
    bounds(6, 12, 100, 201),
    (n) => register({ name: text(n) }),
    (d) => assert.ok(d.id),
  );
  await group(
    "Check the registration password",
    bounds(8, 15, 72, 201),
    (n) => {
      const p = "Aa1!" + text(n - 4);
      return register({ password: p, confirmPassword: p });
    },
    (d) => assert.ok(d.id),
  );
  await group(
    "Sign in",
    [
      ["correct", 200],
      ["wrong", 401],
      [72, 401],
      [73, 401],
    ],
    (v) => [
      "",
      "POST",
      "/auth/login",
      {
        email: tester.data.email,
        password: v === "correct" ? password : v === "wrong" ? v : text(v),
      },
    ],
    (d) => assert.ok(d.token),
  );
  await group(
    "Edit a profile",
    bounds(6, 14, 100),
    (n) => [
      user,
      "PUT",
      "/profile",
      { name: text(n), email: tester.data.email },
    ],
    (d, n) => assert.equal(d.name, text(n)),
  );
  await group(
    "Send a message",
    bounds(5, 25, 500, 201),
    (n) => [
      "",
      "POST",
      "/contact",
      { name: "Sam", email: tester.data.email, message: text(n) },
    ],
    (d) => assert.equal(d.message, "Sent for review"),
  );
  const ids = [
    [24, 200],
    ["missing", 404],
    [23, 400],
    [25, 400],
  ];
  const id = (n, key) =>
    n === 24 ? key : "f".repeat(n === "missing" ? 24 : n);
  const msg = (await setup(admin, "GET", "/messages"))[0];
  await group(
    "Approve feedback",
    ids,
    (n) => [
      admin,
      "PATCH",
      "/messages/" + id(n, msg._id),
      { status: "approved" },
    ],
    (d) => assert.equal(d.status, "approved"),
  );
  await group(
    "Create a category",
    bounds(2, 10, 70),
    (n) => [admin, "POST", "/category", { name: text(n) }],
    (d, n) => assert.equal(d.name, text(n)),
  );
  const cat = await setup(admin, "POST", "/category", { name: "Test jobs" });
  await group(
    "Rename a category",
    bounds(2, 12, 70),
    (n) => [admin, "PUT", "/category/" + cat._id, { name: "y".repeat(n) }],
    (d, n) => assert.equal(d.name, "y".repeat(n)),
  );
  const base = {
    name: "Deep clean",
    description: "House cleaning",
    price: 30,
    kind: "visit",
    stock: 1,
    catId: cat._id,
  };
  const create = (fields) => [
    admin,
    "POST",
    "/product",
    { ...base, ...fields },
  ];
  await group(
    "Publish a service",
    bounds(3, 16, 70),
    (n) => create({ name: text(n) }),
    (d, n) => assert.equal(d.live.name, text(n)),
  );
  const service = await setup(...create({}));
  const edit = (fields) => [
    admin,
    "PUT",
    "/product/" + service._id,
    { ...base, ...fields },
  ];
  await group(
    "Edit the description",
    bounds(1, 20, 500),
    (n) => edit({ description: text(n) }),
    (d, n) => assert.equal(d.live.description, text(n)),
  );
  await group(
    "Change the price",
    bounds(0.01, 25, 10000, 200, 0.01),
    (n) => edit({ price: n }),
    (d, n) => assert.equal(d.live.price, n),
  );
  await setup(...edit({}));
  const extra = await setup(
    ...create({ name: "Windows", kind: "extra", stock: 3, price: 5 }),
  );
  const change = (n) => [
    admin,
    "PUT",
    "/product/" + extra._id,
    { ...extra.live, stock: n },
  ];
  await group("Set extra service stock", bounds(0, 5, 50), change, (d, n) =>
    assert.equal(d.live.stock, n),
  );
  await setup(...change(3));
  await group(
    "Search services",
    [
      ["Deep", 200],
      ["none", 200],
      [0, 400],
      [1, 200],
      [100, 200],
      [101, 400],
    ],
    (v) => [
      "",
      "GET",
      "/products?search=" +
        (v === 0 ? "%20" : typeof v === "number" ? text(v) : v),
    ],
    (d, v) => assert.equal(d.length, v === "Deep" ? 1 : v === 1 ? 3 : 0),
  );
  await group(
    "View a service",
    ids,
    (n) => ["", "GET", "/product/" + id(n, service._id)],
    (d) => assert.equal(d.live.name, base.name),
  );
  const add = (productId, quantity = 1) => [
    user,
    "POST",
    "/cart",
    { productId, quantity },
  ];
  const clear = () => setup(user, "DELETE", "/cart");
  const qty = (d, n) => assert.equal(d.items[0].quantity, n);
  await group(
    "Add an extra",
    bounds(1, 2, 3),
    async (n) => {
      await clear();
      return add(extra._id, n);
    },
    qty,
  );
  await setup(...add(extra._id));
  await group(
    "Update cart quantity",
    bounds(1, 2, 3),
    (n) => [user, "PUT", "/cart/" + extra._id, { quantity: n }],
    qty,
  );
  await group(
    "Remove a cart item",
    [
      [24, 200],
      ["missing", 200],
      [23, 400],
      [25, 400],
    ],
    async (n) => {
      await clear();
      await setup(...add(extra._id));
      return [user, "DELETE", "/cart/" + id(n, extra._id)];
    },
    (d, n) => assert.equal(d.items.length, n === 24 ? 0 : 1),
  );
  async function book(fields) {
    await clear();
    await setup(...add(service._id));
    return [
      user,
      "POST",
      "/bookings",
      { date: "2099-01-10", address: "Amman 123", total: 30, ...fields },
    ];
  }
  await group(
    "Confirm the cart total",
    [
      [30, 200],
      [20, 409],
      [29.99, 409],
      [30.01, 409],
    ],
    (n) => book({ total: n }),
    (d) => assert.equal(d.total, 30),
  );
  await group(
    "Enter the booking address",
    bounds(5, 30, 200),
    (n) => book({ address: text(n) }),
    (d, n) => assert.equal(d.address, text(n)),
  );
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Amman",
  }).format(new Date());
  const yesterday = new Date(Date.parse(today) - 86400000)
    .toISOString()
    .slice(0, 10);
  await group(
    "Select a booking date",
    [
      ["2099-01-10", 200],
      ["2099-02-30", 400],
      [yesterday, 400],
      [today, 200],
      ["9998-12-31", 200],
      ["9999-01-01", 400],
    ],
    (date) => book({ date, address: "Irbid 451" }),
    (d, n) => assert.equal(d.date, n),
  );
  const pending = (await setup(user, "GET", "/bookings"))[0];
  assert.equal(
    (
      await setup(user, "PATCH", "/bookings/" + pending._id, {
        status: "cancelled",
      })
    ).status,
    "cancelled",
  );
  await clear();
  await setup(...add(extra._id));
  await setup(...change(0));
  assert.equal((await setup(user, "GET", "/cart")).total, 0);
  assert.equal((await setup("", "GET", "/products?kind=extra")).length, 1);
  assert.ok((await setup(admin, "GET", "/management")).length);
  const team = await setup(admin, "GET", "/bookings?team=yes");
  const next = team.find((b) => b.status === "pending");
  assert.equal(
    (
      await setup(admin, "PATCH", "/bookings/" + next._id, {
        status: "confirmed",
      })
    ).status,
    "confirmed",
  );
  mkdirSync("results", { recursive: true });
  writeFileSync("results/cases.json", JSON.stringify(results, null, 2));
  console.log(results.flatMap((r) => r.rows).length, "requirement checks");
}
