import mongoose from "mongoose";
const id = mongoose.Schema.Types.ObjectId;
const schema = new mongoose.Schema(
  {
    user: { type: id, ref: "User", required: true },
    items: [
      {
        product: { type: id, ref: "Product" },
        quantity: Number,
        name: String,
        price: Number,
        kind: String,
      },
    ],
    address: String,
    date: String,
    end: String,
    total: Number,
    employee: { type: id, ref: "User" },
    status: {
      type: String,
      enum: ["cart", "pending", "confirmed", "completed", "cancelled"],
      default: "cart",
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);
schema.index(
  { user: 1 },
  { unique: true, partialFilterExpression: { status: "cart" } },
);
schema.index(
  { user: 1, date: 1, address: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["pending", "confirmed", "completed"] },
    },
  },
);
export default mongoose.model("Booking", schema);
