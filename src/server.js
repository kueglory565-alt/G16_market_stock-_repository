const { openDatabase } = require("./db");
const { createApp } = require("./app");

const db = openDatabase();
const app = createApp(db);
const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`MarketStock listening on http://localhost:${port}`);
});
