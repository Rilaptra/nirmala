import { Hono } from "hono";

const app = new Hono();
app.get("/", (c) => c.json({ message: "Nirmala Engine Core" }));
export default app;
