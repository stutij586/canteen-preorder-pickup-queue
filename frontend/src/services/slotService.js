import api from "./api";

export async function fetchSlots() {
  const { data } = await api.get("/slots");
  return data; // { slots: [...] }
}

export async function fetchSlotAvailability() {
  const { data } = await api.get("/slots/availability");
  return data; // { availability: [...] }
}
