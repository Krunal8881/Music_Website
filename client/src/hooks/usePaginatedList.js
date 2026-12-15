import { useEffect, useState } from "react";
import api from "../services/api.js";

export default function usePaginatedList(path, params, fallbackMessage) {
  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    api
      .get(path, { params: JSON.parse(paramsKey) })
      .then(({ data }) => {
        if (!active) return;
        setItems(data.items);
        setTotalPages(data.totalPages);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || fallbackMessage);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [path, paramsKey, fallbackMessage]);

  return { items, setItems, totalPages, isLoading, error };
}
