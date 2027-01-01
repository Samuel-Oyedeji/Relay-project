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

import express from "express";
const home = express();
const port = Number(process.env.PORT || 4173) + 5;
home.use(express.static("dist/home"));
home.use(express.static("dist", { index: false }));
home.listen(port, "127.0.0.1", () =>
  console.log("Rellay http://localhost:" + port),
);
