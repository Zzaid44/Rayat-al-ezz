import { Link, useNavigate } from "react-router-dom";
import { Fields, Submit } from "../../Shared/Fields";
import { send } from "../../../api";
export default function Account({ page, user, setUser }) {
  const navigate = useNavigate();
  const fields = [];
  if (page !== "Login")
    fields.push(["name", "Full name (6+ characters)", "text", user?.name]);
  fields.push(["email", "Email", "email", user?.email]);
  if (page === "Contact") fields.push(["message", "Your feedback", "textarea"]);
  else if (page !== "Profile")
    fields.push(["password", "Password", "password"]);
  if (page === "Register")
    fields.push(["confirmPassword", "Confirm password", "password"]);
  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    if (page === "Contact") {
      if (await send("post", "/contact", data, "Thank you. Sent for review."))
        form.reset();
    } else if (page === "Profile") {
      const updated = await send("put", "/profile", data, "Profile saved");
      if (updated) setUser(updated);
    } else if (page === "Register") {
      if (await send("post", "/auth/register", data, "Account created"))
        navigate("/login");
    } else {
      const result = await send("post", "/auth/login", data);
      if (!result) return;
      sessionStorage.token = result.token;
      const account = await send("get", "/profile");
      if (account) {
        setUser(account);
        navigate(account.role === "user" ? "/home" : "/" + account.role);
      }
    }
  }
  return (
    <form className="panel narrow" onSubmit={submit}>
      <h1>{page === "Contact" ? "Contact us" : page}</h1>
      {page === "Contact" && (
        <p>
          Approved feedback appears here on our home page with your name. Your
          email stays private.
        </p>
      )}
      {page === "Register" && (
        <p>
          Use at least eight characters with upper and lower case, a number and
          a symbol.
        </p>
      )}
      {page === "Profile" && <span>Account type · {user.role}</span>}
      <Fields fields={fields} />
      <Submit>
        {page === "Profile"
          ? "Save changes"
          : page === "Contact"
            ? "Send feedback"
            : page}
      </Submit>
      {page === "Login" && <Link to="/register">Create an account</Link>}
    </form>
  );
}
