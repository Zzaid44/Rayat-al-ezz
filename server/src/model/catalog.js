import mongoose from "mongoose";
const { Schema } = mongoose;
const id = Schema.Types.ObjectId;
const name = {
  type: String,
  trim: true,
  required: true,
  minlength: 2,
  maxlength: 70,
};
export const Category = mongoose.model(
  "Category",
  new Schema({ name }, { timestamps: true }),
);
const details = new Schema(
  {
    name,
    description: { type: String, required: true, maxlength: 500 },
    price: { type: Number, required: true, min: 0.01, max: 10000 },
    stock: { type: Number, required: true, min: 0, max: 50 },
    kind: { type: String, enum: ["monthly", "visit", "extra"], required: true },
    catId: { type: id, ref: "Category", required: true },
  },
  { _id: false },
);
const productSchema = new Schema(
  {
    owner: { type: id, ref: "User" },
    live: details,
    proposal: details,
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      required: true,
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);
for (const [model, key] of [
  [Category.schema, "name"],
  [productSchema, "live.name"],
]) {
  model.index(
    { [key]: 1 },
    { unique: true, sparse: true, collation: { locale: "en", strength: 2 } },
  );
}
export const Product = mongoose.model("Product", productSchema);
