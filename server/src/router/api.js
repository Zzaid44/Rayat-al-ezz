import express from "express";
import { protect, allow } from "../middleware/protect.js";
import {
  register,
  login,
  logout,
  profile,
  manage,
} from "../controller/auth.controller.js";
import {
  list,
  save,
  review,
  category,
} from "../controller/product.controller.js";
import {
  cart,
  bookings,
  updateBooking,
} from "../controller/booking.controller.js";
import User from "../model/user.js";
import Contact from "../model/contact.js";
import { Category, Product } from "../model/catalog.js";
import { str, id, check, found, email } from "../check.js";
const router = express.Router();
const admin = allow("admin");
const staff = allow("employee", "admin");
router.param("id", (req, res, next, value) => {
  id(value);
  next();
});
router.post("/auth/register", register);
router.post("/auth/login", login);
router.get("/products", list);
router.get("/product/:id", async (req, res) =>
  res.json(
    found(
      await Product.findOne({
        _id: req.params.id,
        live: { $exists: true },
      }).select("live"),
    ),
  ),
);
router.get("/categories", async (req, res) => res.json(await Category.find()));
router.post("/contact", async (req, res) => {
  await Contact.create({
    name: str(req.body.name, 2, 60),
    email: email(req.body.email),
    message: str(req.body.message, 5, 500),
  });
  res.status(201).json({ message: "Sent for review" });
});
router.get("/feedback", async (req, res) =>
  res.json(await Contact.find({ status: "approved" }).select("name message")),
);
router.use(protect);
router.post("/auth/logout", logout);
router.get("/profile", (req, res) => res.json(req.user));
router.put("/profile", profile);
router.get("/users", admin, async (req, res) =>
  res.json(await User.find().select("-hashed_password")),
);
router.put("/user/:id", admin, manage);
router.delete("/user/:id", admin, manage);
router.post("/category", admin, category);
router.put("/category/:id", admin, category);
router.delete("/category/:id", admin, category);
router.get("/management", staff, async (req, res) =>
  res.json(
    await Product.find(
      req.user.role === "admin" ? {} : { owner: req.user.id },
    ).sort("-updatedAt"),
  ),
);
router.post("/product", staff, save);
router.put("/product/:id", staff, save);
router.patch("/product/:id", admin, review);
router.delete("/product/:id", admin, async (req, res) =>
  res.json(found(await Product.findByIdAndDelete(req.params.id))),
);
router.get("/cart", cart);
router.post("/cart", cart);
router.put("/cart/:id", cart);
router.delete("/cart/:id", cart);
router.delete("/cart", cart);
router.post("/bookings", cart);
router.get("/bookings", bookings);
router.patch("/bookings/:id", updateBooking);
router.get("/messages", admin, async (req, res) =>
  res.json(await Contact.find().sort("-createdAt")),
);
router.patch("/messages/:id", admin, async (req, res) => {
  const { status } = req.body;
  check(["approved", "rejected"].includes(status));
  res.json(
    found(
      await Contact.findOneAndUpdate(
        { _id: req.params.id, status: "pending" },
        { status },
        { returnDocument: "after" },
      ),
    ),
  );
});
export default router;
