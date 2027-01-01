import { Category, Product } from "../model/catalog.js";
import { check, id, str, found } from "../check.js";
export async function list(req, res) {
  const filter = { live: { $exists: true } };
  const { search, kind, category } = req.query;
  if (category) filter["live.catId"] = id(category);
  if (kind) filter["live.kind"] = str(kind);
  const products = await Product.find(filter).select("live").sort("live.name");
  const term = search ? str(search).toLowerCase() : "";
  res.json(products.filter((p) => p.live.name.toLowerCase().includes(term)));
}
export async function save(req, res) {
  const { price, stock, kind } = req.body;
  check(
    Number.isFinite(price) &&
      Math.abs(price * 100 - Math.round(price * 100)) < 0.000001 &&
      Number.isInteger(stock),
    "Check price and quantity",
  );
  check(
    ["monthly", "visit", "extra"].includes(kind) &&
      (kind === "extra" || stock <= 1),
    "Invalid service type or limit",
  );
  const details = {
    name: str(req.body.name, 3, 70),
    description: str(req.body.description, 1, 500),
    catId: id(req.body.catId),
    price,
    stock,
    kind: str(kind),
  };
  found(await Category.exists({ _id: details.catId }));
  const product = req.params.id
    ? found(await Product.findById(req.params.id))
    : new Product({ owner: req.user.id });
  check(product.status !== "pending", "Review the pending request first", 409);
  check(
    !(await Product.exists({
      _id: { $ne: product._id },
      $or: [
        { "live.name": details.name },
        { "proposal.name": details.name, status: "pending" },
      ],
    }).collation({ locale: "en", strength: 2 })),
    "Service already exists",
    409,
  );
  if (req.user.role === "employee") {
    check(String(product.owner) === req.user.id, "Only your services", 403);
    product.proposal = details;
    product.status = "pending";
  } else {
    product.live = details;
    product.proposal = undefined;
    product.status = "approved";
  }
  res.json(await product.save());
}
export async function review(req, res) {
  const product = found(await Product.findById(req.params.id));
  check(product.status === "pending", "Already reviewed", 409);
  check(
    String(product.owner) !== req.user.id,
    "Another admin must review your request",
    403,
  );
  check(["approved", "rejected"].includes(req.body.status));
  product.status = req.body.status;
  if (product.status === "approved") {
    found(await Category.exists({ _id: product.proposal.catId }));
    product.live = product.proposal.toObject();
    product.proposal = undefined;
  }
  res.json(await product.save());
}
export async function category(req, res) {
  if (req.method === "DELETE") {
    check(
      !(await Product.exists({
        $or: [
          { "live.catId": req.params.id },
          { "proposal.catId": req.params.id },
        ],
      })),
      "Category is in use",
      409,
    );
    return res.json(found(await Category.findByIdAndDelete(req.params.id)));
  }
  const data = { name: str(req.body.name, 2, 70) };
  res.json(
    req.params.id
      ? found(
          await Category.findByIdAndUpdate(req.params.id, data, {
            returnDocument: "after",
            runValidators: true,
          }),
        )
      : await Category.create(data),
  );
}
