import { NavLink, Link } from "react-router-dom";
import { send } from "../../api";
export default function Header({ user }) {
  async function logout() {
    await send("post", "/auth/logout");
    sessionStorage.removeItem("token");
    location.assign("/");
  }
  return (
    <header>
      <nav>
        <Link className="brand" to="/">
          Rayat Al Ezz
        </Link>
        <NavLink to="/products">Services</NavLink>
        <NavLink to="/contact">Contact</NavLink>
        {user ? (
          <>
            <NavLink to="/cart">Cart</NavLink>
            <NavLink to="/bookings">My bookings</NavLink>
            <NavLink to="/profile">Profile</NavLink>
            {user.role !== "user" && (
              <NavLink to={"/" + user.role}>Dashboard</NavLink>
            )}
            <button onClick={logout}>Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <NavLink className="primary" to="/register">
              Register
            </NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
