import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../model/user.js";
import Booking from "../model/booking.js";
import { check, email, str, found } from "../check.js";
export async function register(req, res) {
  const { password, confirmPassword } = req.body;
  check(
    typeof password === "string" &&
      password === confirmPassword &&
      Buffer.byteLength(password) <= 72 &&
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{8,}$/.test(password),
    "Match both passwords and include upper and lower case, a digit and a symbol (8–72 bytes)",
  );
  const user = await User.create({
    name: str(req.body.name, 6),
    email: email(req.body.email),
    hashed_password: await bcrypt.hash(password, 10),
  });
  res.status(201).json({ id: user.id });
}
export async function login(req, res) {
  const user = await User.findOne({ email: email(req.body.email) });
  const password = req.body.password;
  check(
    user?.active &&
      typeof password === "string" &&
      Buffer.byteLength(password) <= 72 &&
      (await bcrypt.compare(password, user.hashed_password)),
    "Invalid login",
    401,
  );
  const token = jwt.sign(
    { id: user.id, version: user.version },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
  res.json({ token });
}
export async function logout(req, res) {
  await User.updateOne({ _id: req.user.id }, { $inc: { version: 1 } });
  res.json({ message: "Signed out" });
}
export async function profile(req, res) {
  check(!("role" in req.body || "active" in req.body), "Protected field", 403);
  res.json(
    found(
      await User.findByIdAndUpdate(
        req.user.id,
        { name: str(req.body.name, 6), email: email(req.body.email) },
        { returnDocument: "after", runValidators: true },
      ).select("-hashed_password"),
    ),
  );
}
export async function manage(req, res) {
  const user = found(await User.findById(req.params.id));
  check(user.id !== req.user.id, "You cannot change your own access");
  check(
    !(await Booking.exists({ employee: user.id, status: "confirmed" })),
    "Finish assigned bookings first",
    409,
  );
  if (req.method === "DELETE") {
    check(
      !(await Booking.exists({ user: user.id, status: { $ne: "cart" } })),
      "Deactivate accounts with booking history",
      409,
    );
    await user.deleteOne();
    await Booking.deleteOne({ user: user.id, status: "cart" });
  } else {
    const { role, active } = req.body;
    check(
      ["user", "employee", "admin"].includes(role) &&
        typeof active === "boolean",
    );
    user.role = role;
    user.active = active;
    user.version++;
    await user.save();
  }
  res.json({ message: "Account updated" });
}
