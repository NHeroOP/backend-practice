import "dotenv/config";
import connectDB from "./db/index.js";
import { app } from "./app.js";

connectDB()
  .then(() => { 
    app.listen(process.env.PORT || 3000, () => {
      console.log("Server is running at port :", process.env.PORT || 3000);
    })
  })
  .catch((err) => {
    console.log("DB Connection Err", err);
    process.exit(1);
  });