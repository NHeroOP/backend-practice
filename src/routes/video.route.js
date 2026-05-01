import { Router } from "express";
import { upload } from "../middlewares/multer.middleware.js";
import { togglePublishStatus, getVideoById, getVideoDetailsById, updateVideoDetails, updateVideoThumbnail, publishVideo, deleteVideoById } from "../controllers/video.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";


const router = Router();
router.use(verifyJWT)


router.route("/details/:videoId")
  .get(getVideoDetailsById)
  .patch(updateVideoDetails);

router.route("/:videoId")
  .get(getVideoById)
  .delete(deleteVideoById);

router.route("/publish").post(upload.fields([
  { name: "videoFile", maxCount: 1 },
  { name: "thumbnail", maxCount: 1 }
]), publishVideo);

router.route("/toggle/publish/:videoId").patch(togglePublishStatus);

router.route("/thumbnail").patch(upload.single("thumbnail"), updateVideoThumbnail);


export default router;