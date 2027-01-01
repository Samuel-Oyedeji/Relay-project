import { sites } from "../backend/sites.mjs";
export default function handler(req, res) {
  const site = sites.get(req.headers.host);
  if (!site) {
    res.statusCode = 404;
    return res.end("Open one of the five Rellay domains configured in ORIGINS.");
  }
  const url = new URL(req.url, "https://" + req.headers.host);
  if (url.pathname === "/api/relay") {
    const path = url.searchParams.get("route");
    if (!path || !/^[a-z0-9_./-]+$/i.test(path) || path.includes("..")) {
      res.statusCode = 404;
      return res.end();
    }
    req.url = "/" + path;
  }
  return site(req, res);
}
