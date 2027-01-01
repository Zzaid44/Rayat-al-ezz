import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "./src/model/user.js";
import { Category, Product } from "./src/model/catalog.js";
import { check, email } from "./src/check.js";
const address = email(process.env.ADMIN_EMAIL);
const password = process.env.ADMIN_PASSWORD;
check(
  password?.length >= 12 && Buffer.byteLength(password) <= 72,
  "Set a private admin password (12–72 bytes)",
);
await mongoose.connect(process.env.CONNECTION_STRING);
try {
  let admin = await User.findOne({ email: address });
  if (!admin)
    admin = await User.create({
      name: "Rayat Manager",
      email: address,
      hashed_password: await bcrypt.hash(password, 10),
      role: "admin",
    });
  check(admin.role === "admin", "Use an unused admin email");
  const services = [
    [
      "Buildings",
      "Building care",
      60,
      "Stairs, elevator and shared entrances. Four visits in one month.",
      "monthly",
    ],
    ["Homes", "Apartment", 25, "Interior floors, kitchen and bathrooms."],
    ["Homes", "House", 35, "Single-floor home including living areas."],
    ["Homes", "Two-floor house", 50, "Both floors and the internal staircase."],
    ["Homes", "Villa", 80, "Interior rooms, stairs and terraces."],
    ["Homes", "Palace", 120, "Large rooms, halls and indoor stairs."],
    ["Extras", "Car wash", 5, "Exterior wash per car.", "extra"],
    ["Extras", "Yard cleaning", 10, "Sweep and wash one yard.", "extra"],
    [
      "Extras",
      "Roof cleaning",
      15,
      "Sweep and wash one accessible roof.",
      "extra",
    ],
  ];
  for (const [group, name, price, description, kind = "visit"] of services) {
    const category =
      (await Category.findOne({ name: group })) ||
      (await Category.create({ name: group }));
    if (!(await Product.exists({ "live.name": name })))
      await Product.create({
        owner: admin.id,
        status: "approved",
        live: {
          name,
          price,
          description,
          kind,
          stock: kind === "extra" ? 5 : 1,
          catId: category.id,
        },
      });
  }
} finally {
  await mongoose.disconnect();
}
