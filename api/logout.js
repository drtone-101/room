import { send, destroySession, withErrors } from "../lib/http.js";

export default withErrors(async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  await destroySession(req, res);
  send(res, 200, { ok: true });
});
