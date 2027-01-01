import { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Header from "./Components/Shared/Header";
import Account from "./Components/Admin/auth/Account";
import Dashboard from "./Components/Admin/Dashboard";
import Home from "./Components/Home/Home";
import Products from "./Components/Products/Products";
import Cart from "./Components/Cart";
import Bookings from "./Components/Bookings";
import { send } from "./api";
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!sessionStorage.token);
  useEffect(() => {
    if (sessionStorage.token)
      send("get", "/profile").then((data) => {
        setUser(data);
        setLoading(false);
      });
  }, []);
  function protect(page, role) {
    if (!user) return <Navigate to="/login" replace />;
    if (role && role !== user.role) return <Navigate to="/home" replace />;
    return page;
  }
  if (loading) return <p>Loading…</p>;
  return (
    <>
      <Toaster />
      <Header user={user} />
      <main>
        <Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/home" element={protect(<Home user={user} />)} />
          {["Login", "Register", "Contact", "Profile"].map((page) => {
            const form = (
              <Account key={page} page={page} user={user} setUser={setUser} />
            );
            return (
              <Route
                key={page}
                path={"/" + page.toLowerCase()}
                element={
                  page === "Profile" ? (
                    protect(form)
                  ) : user && page !== "Contact" ? (
                    <Navigate
                      to={user.role === "user" ? "/home" : "/" + user.role}
                      replace
                    />
                  ) : (
                    form
                  )
                }
              />
            );
          })}
          <Route
            path="/products"
            element={<Products key="list" user={user} />}
          />
          <Route
            path="/products/:id"
            element={<Products key="detail" user={user} />}
          />
          <Route path="/cart" element={protect(<Cart />)} />
          <Route path="/bookings" element={protect(<Bookings />)} />
          {["admin", "employee"].map((role) => (
            <Route
              key={role}
              path={"/" + role}
              element={protect(<Dashboard user={user} />, role)}
            />
          ))}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <footer>Rayat Al Ezz Cleaning Services · Prices in JOD</footer>
    </>
  );
}
