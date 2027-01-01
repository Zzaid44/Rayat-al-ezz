import app from "./app.js";
import { connectDB } from "./src/config/db.js";
import mongoose from "mongoose";
if (!process.env.CONNECTION_STRING || !(process.env.JWT_SECRET?.length >= 32))
  throw Error("Check server/.env");
await connectDB();
await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
app.listen(process.env.PORT || 5050, () => console.log("API ready"));
