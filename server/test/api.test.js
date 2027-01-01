import { mkdirSync, writeFileSync } from "node:fs";
import { requirements } from "../scripts/requirements.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import app from "../app.js";
import User from "../src/model/user.js";
test("Cleaning service API", async (t) => {
  const uri = process.env.TEST_CONNECTION_STRING;
  assert(uri, "Set TEST_CONNECTION_STRING");
  process.env.JWT_SECRET = randomUUID();
  await mongoose.connect(uri, {
    dbName: "rayat_test_" + randomUUID().replaceAll("-", ""),
  });
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  let count = 0;
  const log = [];
  async function call(token, method, path, body, status = 200) {
    const result = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api" + path,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(body),
      },
    );
    const data = await result.json();
    assert.equal(
      result.status,
      status,
      method + " " + path + " " + data.message,
    );
    count++;
    log.push([
      method,
      path.replace(/[a-f0-9]{24}/gi, ":id"),
      status,
      result.status,
    ]);
    return data;
  }
  const password = randomUUID() + "Aa1!";
  async function account(name) {
    const data = {
      email: name + "@example.com",
      name,
      password,
      confirmPassword: password,
      role: "admin",
    };
    const { id } = await call("", "POST", "/auth/register", data, 201);
    assert.equal((await User.findById(id)).role, "user");
    if (name === "Manager") await User.findByIdAndUpdate(id, { role: "admin" });
    return {
      id,
      data,
      token: (await call("", "POST", "/auth/login", data)).token,
    };
  }
  const { token: a } = await account("Manager");
  const { token: u, data } = await account("Customer");
  const person = await account("Worker");
  const path = "/user/" + person.id;
  await call("", "POST", "/auth/register", data, 409);
  await call("", "GET", "/cart", undefined, 401);
  await call(u, "GET", "/users", undefined, 403);
  await call(u, "PUT", "/profile", data, 403);
  await call(u, "PUT", "/profile", { name: "New Customer", email: data.email });
  assert.equal((await call(u, "GET", "/profile")).name, "New Customer");
  await call(a, "GET", "/users");
  const cat = await call(a, "POST", "/category", { name: "Homes" });
  await call(a, "PUT", "/category/" + cat._id, { name: "Buildings" });
  await call("", "GET", "/categories");
  const s = {
    catId: cat._id,
    kind: "monthly",
    price: 60,
    name: "Building",
    description: "Monthly plan",
    stock: 1,
  };
  await call(u, "POST", "/product", s, 403);
  await call("", "GET", "/product/bad", undefined, 400);
  let key;
  await call(a, "PUT", path, { role: "employee", active: true });
  await call(person.token, "GET", "/profile", undefined, 401);
  const e = (await call("", "POST", "/auth/login", person.data)).token;
  key = "/product/" + (await call(e, "POST", "/product", s))._id;
  await call(e, "GET", "/management");
  await call(e, "PATCH", key, { status: "approved" }, 403);
  await call("", "GET", key, undefined, 404);
  await call(a, "PATCH", key, { status: "approved" });
  await call(e, "PUT", key, { ...s, price: 80 });
  assert.equal((await call("", "GET", key)).live.price, 60);
  await call(a, "PATCH", key, { status: "rejected" });
  assert.equal((await call("", "GET", key)).live.price, 60);
  await call(e, "PUT", key, { ...s, price: 65 });
  await call(a, "PATCH", key, { status: "approved" });
  assert.equal((await call("", "GET", key)).live.price, 65);
  await call(a, "PUT", key, s);
  await call(
    "",
    "POST",
    "/contact",
    { name: "Sam", email: data.email, message: "Great service" },
    201,
  );
  assert.equal((await call("", "GET", "/feedback")).length, 0);
  const msg = (await call(a, "GET", "/messages"))[0];
  await call(a, "PATCH", "/messages/" + msg._id, { status: "approved" });
  assert.equal((await call("", "GET", "/feedback"))[0].email, undefined);
  assert.equal((await call("", "GET", "/feedback")).length, 1);
  assert.equal(
    (await call("", "GET", "/products?search=build&category=" + cat._id))
      .length,
    1,
  );
  const extra = await call(a, "POST", "/product", {
    ...s,
    name: "Car wash",
    kind: "extra",
    price: 5,
    stock: 3,
  });
  const add = { productId: extra._id, quantity: 1 };
  await call(u, "POST", "/cart", add);
  assert.equal((await call(u, "POST", "/cart", add)).items.length, 1);
  await call(u, "PUT", "/cart/" + extra._id, { quantity: 4 }, 400);
  await call(u, "PUT", "/cart/" + extra._id, { quantity: 1 });
  await call(u, "DELETE", "/cart/" + extra._id);
  await call(u, "POST", "/cart", add);
  const booking = { date: "2099-01-31", address: "Amman 123", total: 65 };
  await call(u, "POST", "/bookings", booking, 400);
  await call(u, "POST", "/cart", {
    productId: key.split("/").pop(),
    quantity: 1,
  });
  assert.equal((await call(u, "GET", "/cart")).total, 65);
  await call(u, "POST", "/bookings", { ...booking, total: 1 }, 409);
  await call(u, "POST", "/bookings", { ...booking, date: "2099-02-30" }, 400);
  const order = await call(u, "POST", "/bookings", booking);
  assert.equal(order.end, "2099-02-28");
  await call(u, "GET", "/bookings");
  await call(u, "GET", "/bookings?team=yes", undefined, 403);
  await call(a, "PATCH", "/bookings/" + order._id, {
    status: "confirmed",
    employee: person.id,
  });
  assert.equal((await call(e, "GET", "/bookings?team=yes")).length, 1);
  await call(e, "PATCH", "/bookings/" + order._id, { status: "completed" });
  await call(u, "DELETE", "/cart");
  await call(a, "DELETE", "/category/" + cat._id, undefined, 409);
  await call(a, "DELETE", "/product/" + extra._id);
  await call(a, "DELETE", key);
  await call(a, "DELETE", "/category/" + cat._id);
  await call(a, "DELETE", path);
  await call(u, "POST", "/auth/logout");
  await call(u, "GET", "/profile", undefined, 401);
  console.log(count, "HTTP checks");
  mkdirSync("results", { recursive: true });
  writeFileSync("results/original.json", JSON.stringify(log, null, 2));
  const tester = await account("Tester");
  await requirements(t, server, a, tester, password);
});
