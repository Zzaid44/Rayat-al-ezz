import mongoose from "mongoose";
export function check(ok, message = "Invalid input", status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
export function str(value, min = 1, max = 100) {
  check(
    typeof value === "string" &&
      value.trim().length >= min &&
      value.trim().length <= max,
    "Check text length (" + min + "–" + max + ")",
  );
  return value.trim();
}
export function id(value) {
  check(
    typeof value === "string" && mongoose.isObjectIdOrHexString(value),
    "Invalid ID",
  );
  return value.toLowerCase();
}
export function email(value) {
  const address = str(value, 5, 150).toLowerCase();
  check(
    /^[a-z0-9._%-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(address),
    "Invalid email",
  );
  return address;
}
export function found(item) {
  check(item, "Record not found", 404);
  return item;
}
