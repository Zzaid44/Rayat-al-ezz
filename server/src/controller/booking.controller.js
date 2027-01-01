import Booking from "../model/booking.js";
import User from "../model/user.js";
import { Product } from "../model/catalog.js";
import { check, found, str, id } from "../check.js";

export async function cart(req, res) {
  const user = req.user.id;
  const order =
    (await Booking.findOne({ user, status: "cart" })) || new Booking({ user });
  if (req.method === "DELETE") {
    order.items = req.params.id
      ? order.items.filter((i) => String(i.product) !== id(req.params.id))
      : [];
  }
  if (req.path !== "/bookings" && ["POST", "PUT"].includes(req.method)) {
    check(req.method !== "POST" || typeof req.body.productId === "string");
    const key = id(req.params.id || req.body.productId);
    const quantity = req.body.quantity;
    check(Number.isInteger(quantity) && quantity > 0, "Invalid quantity");
    const item = order.items.find((i) => String(i.product) === key);
    if (req.method === "PUT") found(item);
    const service = found((await Product.findById(key))?.live);
    const count =
      req.method === "POST" ? quantity + (item?.quantity || 0) : quantity;
    check(
      count <= service.stock && (service.kind === "extra" || count === 1),
      "Quantity unavailable",
    );
    if (item) item.quantity = count;
    else order.items.push({ product: key, quantity });
  }
  const products = await Product.find({
    _id: { $in: order.items.map((i) => i.product) },
  });
  let cents = 0;
  let base = 0;
  let valid = true;
  for (const item of order.items) {
    const service = products.find((p) => p.id === String(item.product))?.live;
    if (!service || item.quantity > service.stock) {
      valid = false;
      item.name = "Unavailable · remove this service";
      item.price = 0;
      continue;
    }
    item.name = service.name;
    item.kind = service.kind;
    item.price = service.price;
    if (service.kind !== "extra") base += item.quantity;
    cents += Math.round(service.price * 100) * item.quantity;
  }
  check(base <= 1, "Choose one main service per booking");
  order.total = cents / 100;
  if (req.path === "/bookings") {
    check(
      valid && base === 1,
      "Select one available main service and remove unavailable items",
    );
    check(
      order.total === req.body.total,
      "Price changed. Refresh your cart",
      409,
    );
    order.address = str(req.body.address, 5, 200);
    const date = str(req.body.date, 10, 10);
    const start = new Date(date + "T00:00:00Z");
    const today = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Amman",
    }).format(new Date());
    check(
      /^\d{4}-\d\d-\d\d$/.test(date) &&
        Number.isFinite(+start) &&
        start.toISOString().slice(0, 10) === date &&
        date >= today &&
        date < "9999-01-01",
      "Choose a valid date from today onward",
    );
    order.date = date;
    if (order.items.some((i) => i.kind === "monthly")) {
      const day = start.getUTCDate();
      start.setUTCMonth(start.getUTCMonth() + 1, 1);
      const last = new Date(
        Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0),
      );
      start.setUTCDate(Math.min(day, last.getUTCDate()));
      order.end = start.toISOString().slice(0, 10);
    }
    order.status = "pending";
  }
  if (req.method !== "GET") await order.save();
  res.json(order);
}

export async function bookings(req, res) {
  const filter = { user: req.user.id };
  if (req.query.team === "yes") {
    check(req.user.role !== "user", "Access denied", 403);
    delete filter.user;
    if (req.user.role === "employee") filter.employee = req.user.id;
  }
  filter.status = { $ne: "cart" };
  res.json(
    await Booking.find(filter).populate("user", "name").sort("-createdAt"),
  );
}
export async function updateBooking(req, res) {
  const order = found(
    await Booking.findOne({ _id: req.params.id, status: { $ne: "cart" } }),
  );
  const { status, employee } = req.body;
  if (status === "cancelled") {
    check(
      req.user.role === "admin" || String(order.user) === req.user.id,
      "Access denied",
      403,
    );
    check(
      order.status === "pending",
      "Only pending bookings can be cancelled",
      409,
    );
  } else if (status === "confirmed") {
    check(req.user.role === "admin", "Admin only", 403);
    check(order.status === "pending", "Already processed", 409);
    if (employee)
      order.employee = found(
        await User.findOne({
          _id: id(employee),
          role: "employee",
          active: true,
        }),
      ).id;
  } else {
    check(
      status === "completed" && order.status === "confirmed",
      "Invalid status change",
    );
    check(
      req.user.role === "admin" ||
        (req.user.role === "employee" &&
          String(order.employee) === req.user.id),
      "Access denied",
      403,
    );
  }
  order.status = status;
  res.json(await order.save());
}
