import { Like } from "../models/Like.model.js";
import { asyncHandler } from '../utils/asyncHandler.js'
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Types } from "mongoose";


export const toggleVideoLike = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    return new ApiError(400, "VideoId is required");
  }

  const existingLikeDoc = await Like.findOneAndDelete(
    { video: videoId, likedBy: req.user._id }
  );

  if (existingLikeDoc) {
    return res.status(200).json(
      new ApiResponse(200, existingLikeDoc, "Like removed on a video Successfully")
    )
  }

  const newLikeDoc = await Like.create({
    video: videoId,
    likedBy: req.user._id
  });

  return res.status(200).json(
    new ApiResponse(200, newLikeDoc, "Like created on a video Successfully")
  )
  
})

export const toggleCommentLike = asyncHandler(async (req, res) => {
  const {commentId} = req.params

  if (!commentId) {
    return new ApiError(400, "commentId is required");
  }

  const existingLikeDoc = await Like.findOneAndDelete(
    { comment: commentId, likedBy: req.user._id }
  );

  if (existingLikeDoc) {
    return res.status(200).json(
      new ApiResponse(200, existingLikeDoc, "Like removed on a comment Successfully")
    )
  }

  const newLikeDoc = await Like.create({
    comment: commentId,
    likedBy: req.user._id
  });

  return res.status(200).json(
    new ApiResponse(200, newLikeDoc, "Like created on a comment Successfully")
  )
})

export const toggleTweetLike = asyncHandler(async (req, res) => {
  const { tweetId } = req.params

  if (!tweetId) {
    return new ApiError(400, "tweetId is required");
  }

  const existingLikeDoc = await Like.findOneAndDelete(
    { tweet: tweetId, likedBy: req.user._id }
  );

  if (existingLikeDoc) {
    return res.status(200).json(
      new ApiResponse(200, existingLikeDoc, "Like removed on a tweet Successfully")
    )
  }

  const newLikeDoc = await Like.create({
    tweet: tweetId,
    likedBy: req.user._id
  });

  return res.status(200).json(
    new ApiResponse(200, newLikeDoc, "Like created on a tweet Successfully")
  )
});

export const getLikedVideos = asyncHandler(async (req, res) => {  
  const { page = 1, limit = 10 } = req.query;


  const aggregate = Like.aggregate([
    { $match: { likedBy: new Types.ObjectId(req.user._id), video: { $exists: true } } },
    {
      $lookup: {
        from: "videos",
        localField: "video",
        foreignField: "_id",
        as: "videos",
        pipeline: [
          {
            $lookup: {
              from: "users",
              localField: "owner",
              foreignField: "_id",
              as: "owner",
              pipeline: [
                {
                  $project: {
                    name: 1
                }}
              ]
            }
          }, {
            $project: {
              _id: 1,
              title: 1,
              views: 1,
              thumbnail: 1,
              owner: { $arrayElemAt: ["$owner", 0] }  
            }
          }
        ]
      }
    },
    { $unwind: "$videos" },
    {
      $project: {
        _id: 0,
        videos
      }
    } 
  ])

  const options = {
    page, limit
  }

  const videos = await Like.aggregatePaginate(aggregate, options);

  return res.status(200).json(
    new ApiResponse(200, videos[0], "Liked videos fetched successfully")
  );
})
