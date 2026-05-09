import "dotenv/config";
import { closeDb, main } from "./enrich-news/cli";

main()
  .catch((error: unknown) => {
    process.stderr.write(`${String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(closeDb);
