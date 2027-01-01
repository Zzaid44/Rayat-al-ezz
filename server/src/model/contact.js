import mongoose from "mongoose";
export default mongoose.model(
  "Contact",
  new mongoose.Schema(
    {
      name: String,
      email: String,
      message: String,
      status: { type: String, default: "pending" },
    },
    { timestamps: true },
  ),
);
