import { useEffect, useState } from "react";
import api from "../api";
export function useData(path) {
  const [data, setData] = useState([]);
  const [state, setState] = useState("Loading…");
  const [count, setCount] = useState(0);
  useEffect(() => {
    let current = true;
    api
      .get(path)
      .then((res) => {
        if (current) {
          setData(res.data);
          setState("");
        }
      })
      .catch(() => {
        if (current) setState("Unable to load data. Refresh to retry.");
      });
    return () => {
      current = false;
    };
  }, [path, count]);
  return [data, () => setCount((n) => n + 1), state];
}
