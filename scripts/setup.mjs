import { existsSync, writeFileSync, readFileSync } from "node:fs";
const target = ".env.local";
if (existsSync(target)) {
  console.log("Your current .env.local is unchanged.");
} else {
  const from = process.argv.includes("--hosted")
    ? "docs/hostinger-settings.txt"
    : "docs/local-settings.txt";
  writeFileSync(target, readFileSync(from), { mode: 0o600, flag: "wx" });
  console.log(
    "Created " +
      target +
      " from " +
      from +
      ". Never commit your local settings.",
  );
}
