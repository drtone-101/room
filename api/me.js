import { send, currentUser, withErrors } from "../lib/http.js";

export default withErrors(async (req, res) => {
  const username = await currentUser(req);
  if (!username) return send(res, 401, { error: "ยังไม่ได้เข้าสู่ระบบ" });
  send(res, 200, { username });
});
