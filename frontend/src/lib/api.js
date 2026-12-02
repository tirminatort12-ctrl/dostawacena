import axios from "axios";

export const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const http = axios.create({ baseURL: API });
const data = (p) => p.then((r) => r.data);

// Auth: AccountProvider registers Clerk's getToken here; every request then carries the session token.
let tokenGetter = null;
export const setTokenGetter = (fn) => {
  tokenGetter = fn;
};
http.interceptors.request.use(async (cfg) => {
  const token = tokenGetter ? await tokenGetter() : null;
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Deliveries. previousGroups = [[File, ...], ...] — up to 4 earlier deliveries, each may have several pages.
export const uploadDelivery = (files, previousGroups = []) => {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  previousGroups.forEach((group, i) => group.forEach((f) => form.append(`previous_${i}`, f)));
  return data(http.post("/deliveries", form));
};
export const loadDemo = () => data(http.post("/demo"));
export const listDeliveries = () => data(http.get("/deliveries"));
export const getDelivery = (id, params) => data(http.get(`/deliveries/${id}`, { params }));
export const updateDelivery = (id, body, params) => data(http.patch(`/deliveries/${id}`, body, { params }));
export const deleteDelivery = (id) => data(http.delete(`/deliveries/${id}`));
export const addItem = (id, params) => data(http.post(`/deliveries/${id}/items`, null, { params }));
export const updateItem = (id, itemId, body, params) =>
  data(http.patch(`/deliveries/${id}/items/${itemId}`, body, { params }));
export const deleteItem = (id, itemId, params) => data(http.delete(`/deliveries/${id}/items/${itemId}`, { params }));
export const listPrices = (q) => data(http.get("/prices", { params: { q } }));

// Account & billing
export const getAccount = () => data(http.get("/account"));
export const updateCompany = (body) => data(http.put("/account/company", body));
export const checkout = (body) => data(http.post("/billing/checkout", body));
export const cancelRenewal = () => data(http.post("/billing/cancel"));
export const listPayments = () => data(http.get("/billing/payments"));

// Files need the auth header, so they are fetched as blobs instead of plain links.
export const download = async (path, filename, params) => {
  const res = await http.get(path, { params, responseType: "blob" });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};
export const filePath = (id, index) => `/deliveries/${id}/files/${index}`;
export const exportPath = (id) => `/deliveries/${id}/export.csv`;
export const exportListPath = "/deliveries/export.csv";
export const invoicePath = (invoiceId) => `/billing/invoices/${invoiceId}/pdf`;

export const errorCode = (err) => {
  const detail = err?.response?.data?.detail;
  return typeof detail === "string" ? detail : "generic";
};
