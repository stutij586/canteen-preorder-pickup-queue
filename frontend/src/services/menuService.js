import api from "./api";

export async function fetchMenu() {
  const { data } = await api.get("/menu");
  return data; // { items: [...] }
}

export async function fetchCategories() {
  const { data } = await api.get("/menu/categories");
  return data; // { categories: [...] }
}
