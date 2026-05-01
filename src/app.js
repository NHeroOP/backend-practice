import cookieParser from "cookie-parser";
import cors from "cors";
import e from "express";

export const app = e();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true,
  }),
);

app.use(
  e.json({
    limit: "16kb",
  }),
);

app.use(
  e.urlencoded({
    extended: true,
    limit: "16kb",
  }),
);

app.use(e.static("public"));

app.use(cookieParser());

// Routes
import userRouter from "./routes/user.routes.js";
import subscriptionRouter from "./routes/subscription.route.js";
import videoRouter from "./routes/video.route.js";
import commentRouter from "./routes/comment.route.js";
import playlistRouter from "./routes/playlist.route.js";

app.use("/api/v1/users", userRouter);
app.use("/api/v1/subscription", subscriptionRouter);
app.use("/api/v1/videos", videoRouter);
app.use("/api/v1/comments", commentRouter);
app.use("/api/v1/playlists", playlistRouter);
