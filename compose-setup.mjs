import { existsSync, appendFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
if (existsSync(".env")) process.loadEnvFile();
for (const key of ["COMPOSE_DB_PASSWORD", "COMPOSE_JWT_SECRET"]) {
  if (!process.env[key])
    appendFileSync(
      ".env",
      "\n" + key + "=" + randomBytes(32).toString("hex") + "\n",
      { mode: 0o600 },
    );
}
console.log("Compose settings ready. Keep .env private.");
