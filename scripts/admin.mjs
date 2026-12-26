import { DatabaseSync } from "node:sqlite";
const [email, action] = process.argv.slice(2);
if (!email || !email.includes("@"))
  throw Error(
    "Use npm run admin -- local-test@example.test after registering on the local demo.",
  );
const db = new DatabaseSync(
  (process.env.DC_DATA_DIR || ".data") + "/india.sqlite",
  { readOnly: false },
);
const result = db
  .prepare("update accounts set admin=? where email=?")
  .run(action === "remove" ? 0 : 1, email.toLowerCase());
if (!result.changes)
  throw Error("Local user not found. Register in the demo first.");
console.log("Updated this local demo account. Reload your browser.");
db.close();
