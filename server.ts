import { sites } from "./backend/sites.mjs";
for (const [host, app] of sites) {
  const port = Number(host.split(":").pop());
  app
    .listen(port, "127.0.0.1", () => console.log("http://" + host))
    .on("error", (e) => {
      console.error(e.message);
      process.exit(1);
    });
}
