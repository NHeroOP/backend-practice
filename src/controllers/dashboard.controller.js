import { Types } from "mongoose"
import { Video } from "../models/video.model.js";
import { Subscription } from "../models/subscription.model.js";
import { Like } from "../models/like.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getChannelStats = asyncHandler(async (req, res) => {
  const channelId = req.user._id;

  if (!channelId) {
    return new ApiError(400, "ChannelId is required")
  }

  const totalVideos = await Video.countDocuments({ owner: channelId });
  const totalViews = await Video.aggregate([
    {
      $match: { owner: new Types.ObjectId(channelId) }
    }, {
      $group: {
        _id: null,
        totalViews: { $sum: "$views" }
      }
    }, {
      addFields: {
        totalViews: { $first: "$totalViews.totalViews" }
      }
    }
  ]);
  const totalSubscribers = await Subscription.countDocuments({ channel: channelId });
  const totalLikes = await Like.countDocuments({ video: channelId });

  return res.status(200).json(
    new ApiResponse(200, {
      totalVideos,
      totalViews: totalViews || 0,
      totalSubscribers,
      totalLikes
    }, "Channel stats fetched successfully")
  );
})

export const getChannelVideos = asyncHandler(async (req, res) => {
  const channelId = req.user._id;

  if (!channelId) {
    return new ApiError(400, "ChannelId is required")
  }
  
  const { page = 1, limit = 10 } = req.query;

  const aggregate = Video.aggregate([
    {
      $match: { owner: new Types.ObjectId(channelId) }
    }, {
      $project: {
        thumbnail: 1,
        title: 1,
        views: 1,
      }
    }
  ]);
  const options = { page, limit };

  const videos = await Video.aggregatePaginate(aggregate, options);

  if (!videos) {
    return new ApiError(500, "Internal error occured while fetching videos")
  }

  return res.status(200).json(
    new ApiResponse(200, videos, "Videos fetched successfully")
  );
})
