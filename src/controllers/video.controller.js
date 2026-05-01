import { Video } from "../models/Video.model.js";
import { asyncHandler } from '../utils/asyncHandler.js'
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { removeOnCloudinary, uploadOnCloudinary } from "../utils/cloudinary.js";
import { Types } from "mongoose";


export const getAllVideos = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, query, sortBy, sortType, userId } = req.query;

  const options = { page, limit };
  
  // TO DO

});


export const getVideoById = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    return new ApiError(400, "VideoId is required")
  }

  const video = await Video.aggregate([
    {
      $match: { _id: new Types.ObjectId(videoId) }
    }, {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "owner",
        pipeline: [
          {
            $project: {
              fullName: 1,
              avatar: 1,
            }
          }
        ]
      }
    }, {
      $project: {
        videoFile: 1,
        thumbnail: 1,
        owner: 1,
        title: 1,
        description: 1,
        duration: 1,
        views: 1,
        isPublished: 1,
        views: 1,
      }
    }
  ]);

  if (!video) {
    return new ApiError(500, "Internal error occured while fetching video")
  }

  return res.status(200).json(
    new ApiResponse(200, video[0], "Video fetched successfully")
  )


})

export const getVideoDetailsById = asyncHandler(async (req, res) => {
  const { videoId } = req.params;


  if (!videoId) {
    return new ApiError(400, "VideoId is required")
  } 

  const video = await Video.aggregate([
    { $match: { _id: new Types.ObjectId(videoId) } },
    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "owner",
        pipeline: [
          {
            $project: {
              fullName: 1,
              avatar: 1,
            }
          }
        ]
      }
    }, {
      $lookup: {
        from: "subscriptions",
        let: { ownerId: "$owner" },
        pipeline: [
          {
            $match: {
              $expr: {
                $eq: ["$channel", "$$ownerId"]
              }
            }
          }, {
            $count: "count"
          }
        ],
        as: "subscribersCountArr"
      }
    }, {
      $lookup: {
        from: "likes",
        let: { videoId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $eq: ["$video", "$$videoId"]
              }
            }
          }, {
            $group: {
              _id: null,
              likesCount: { $sum: 1 },
              isLiked: {
                $max: {
                  $cond: [
                    { $eq: ["$likedBy", new Types.ObjectId(req.user?._id)] },
                    1,
                    0 
                  ]
                }
              }
            }
          }
        ],
        as: "likesInfo"
      }
    }, {
      $lookup: {
        from: "comments",
        let: { videoId: "$_id"},
        pipeline: [
          {
            $match: { 
              $expr: {
                $eq: ["$video", "$$videoId"]
              }
            }
          }, {
            $count: "count"
          }
        ],
        as: "commentsCountArr"
      }
    }, {
      $lookup: {
        from: "subscriptions",
        let: { ownerId: "$owner"},
        pipeline: [
          {
            $match: { 
              $expr: {
                $and: [
                  { $eq: ["$channel", "$$ownerId"] },
                  { $eq: ["$subscriber", new Types.ObjectId(req.user?._id)] }
                ]
              }
            }
          }
        ],
        as: "subscribedByDoc"
      }
    }, {
      $addFields: {
        owner: { $first: "$owner" },
        subscribersCount: {
          $ifNull: [
            { $arrayElemAt: ["$subscribersCountArr.count", 0] }, 0   
        ]},
        
        likesCount: {
          $ifNull: [
            { $arrayElemAt: ["$likesInfo.likesCount", 0] }, 0   
        ]},
        commentsCount: {
          $ifNull: [
            { $arrayElemAt: ["$commentsCountArr.count", 0] }, 0   
        ]},
        isLiked: {
          $ifNull: [
            { $arrayElemAt: ["$likesInfo.isLiked", 0] }, 0   
        ]},
        isSubscribed: {
          $gt: [ { $size: "$subscribedByDoc"}, 0 ]
        },
      }
    }, {
      $project: {
        videoFile: 1,
        thumbnail: 1,
        owner: 1,
        title: 1,
        description: 1,
        duration: 1,
        views: 1,
        subscribersCount: 1,
        likedCount: 1,
        isLiked: 1,
        commentsCount: 1,
        isSubscribed: 1
      }
    }
  ])

  return res.status(200).json(
    new ApiResponse(200, video[0], "Video details fetched successfully")
  )
});

export const publishVideo = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    throw new ApiError(401, "Unauthorized");
  }

  const { title, description } = req.body;
  if (
    [title, description].some((field) => field?.trim() === "")
  ) {
    throw new ApiError(400, "Title and description are required");
  }

  const videoFileLocalPath = req.files?.videoFile[0]?.path;;
  const thumbnailLocalPath = req.files?.thumbnail[0]?.path;

  if (!videoFileLocalPath || !thumbnailLocalPath) {
    throw new ApiError(400, "Video file and thumbnail are required");
  }

  const videoFile = await uploadOnCloudinary(videoFileLocalPath);
  const thumbnail = await uploadOnCloudinary(thumbnailLocalPath);

  if (!videoFile || !thumbnail) { 
    throw new ApiError(500, "Failed to upload video or thumbnail");
  }

  const duration = videoFile.duration;

  if (!duration) { 
    throw new ApiError(500, "Failed to retrieve video duration");
  }

  const video = await Video.create({
    videoFile: videoFile.url,
    thumbnail: thumbnail.url,
    title,
    description,
    duration,
    owner: req.user._id,
  })

  const createdVideo = await Video.findById(video._id);
  if (!createdVideo) {
    throw new ApiError(500, "Video Creation failed");
  };

  return res.status(201).json(
    new ApiResponse(201, createdVideo, "Video")
  );

});

export const togglePublishStatus = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    throw new ApiError(401, "User not authorized")
  }

  const { videoId } = req.body;

  if (!videoId) {
    throw new ApiError(400, "Video Id is required")
  } 

  const video = await Video.findByIdAndUpdate(videoId, {
    $set: {
      isPublished: {
        $not: "$isPublished"
    } }
  }, { returnDocument: "after" });

  if (!video) {
    throw new ApiError(404, "Video not found")
  }

  return res.status(200).json(
    new ApiResponse(200, video, "Video publish status updated")
  );

})

export const updateVideoDetails = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    throw new ApiError(401, "User not authorized")
  }

  const { videoId, title, description } = req.body;

  if (!videoId) {
    throw new ApiError(400, "Video Id is required")
  }

  const video = await Video.findByIdAndUpdate(videoId, {
    $set: {
      title, description
    }
  }, { returnDocument: "after" });

  if (!video) {
    throw new ApiError(404, "Video not found");
  }

  return res.status(200).json(
    new ApiResponse(200, video, "Video text details changed successfully")
  );
});

export const updateVideoThumbnail = asyncHandler(async (req, res) => {
  const { videoId } = req.body;

  if (!videoId) {
    throw new ApiError(400, "Video Id is required");
  }

  const thumbnailLocalPath = req.file?.path

  if (!thumbnailLocalPath) {
    throw new ApiError(400, "New Thumbnail is required");
  }

  const thumbnail = await uploadOnCloudinary(thumbnailLocalPath);

  if (!thumbnail) {
    throw new ApiError(500, "Error while uploading thumbnail")
  }

  const video = await Video.findByIdAndUpdate(videoId, {
    $set: { thumbnail: thumbnail.url }
  });

  if (!video) {
    throw new ApiError(500, "Unable to update video");
  }

  await removeOnCloudinary(video.thumbnail);

  return res.status(200).json(
    new ApiResponse(200, video, "Thumbnail updated successfully")
  )
});

export const deleteVideoById = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new ApiError(400, "VideoId is required");
  }

  const video = await Video.findOneAndDelete({
    _id: videoId,
    owner: req.user?._id
  })

  if (!video) {
    throw new ApiError("Video not found")
  }
});