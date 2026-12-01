
import api from "../api/axios";

export const getFunctions = async () => {
  const response = await api.get("/api/function/");
  return response.data;
};

export const addFunction = async (functionData) => {
  const response = await api.post("/api/function/add", functionData);
  return response.data;
};
