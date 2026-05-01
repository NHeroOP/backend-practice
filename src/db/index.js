import mongoose from "mongoose";


export default async function connectDB() {
  try {
    const connection = await mongoose.connect(process.env.MONGODB_URI);
    console.log("DB connected successfully")
  } catch (err) {
    console.log("MONGODB Connection Err", err);
    process.exit(1);
  }
}