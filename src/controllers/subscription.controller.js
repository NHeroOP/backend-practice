import { Subscription } from "../models/Subscription.model.js";
import { asyncHandler } from '../utils/asyncHandler.js'
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';


export const toggleSubscription = asyncHandler(async (req, res) => { 
  const { channelId } = req.params;

  if (!channelId) {
    return new ApiError(400, "ChannelId is required");
  }

  const existingSubscription = await Subscription.findOneAndDelete({
    channel: channelId,
    subscriber: req.user._id
  });

  if (existingSubscription) {
    return res.status(200).json(
      new ApiResponse(200, existingSubscription, "Unsubscribed from the channel successfully")
    )
  }

  const newSubscription = await Subscription.create({
    channel: channelId,
    subscriber: req.user._id
  });

  return res.status(200).json(
    new ApiResponse(200, newSubscription, "Subscribed to the channel successfully")
  )
});

export const getUserChannelSubscribers = asyncHandler(async (req, res) => { 
  const { channelId } = req.params;
  if (!channelId) {
    return new ApiError(400, "ChannelId is required");
  }

  const subscribers = await Subscription.aggregate([
    { $match: { channel: channelId } },
    {
      $lookup: {
        from: "users",
        localField: "subscriber",
        foreignField: "_id",
        as: "subscriberDetails",
        pipeline: [
          {
            $project: {
              fullName: 1,
              avatar: 1
            }
          }
        ]
      }
    },
    {
      $unwind: "$subscriberDetails"
    },
    {
      $project: {
        _id: 0,
        subscriberId: "$subscriberDetails._id",
        subscriberName: "$subscriberDetails.fullName",
        subscriberAvatar: "$subscriberDetails.avatar"
      }
    }
  ])
})

export const getSubscribedChannels = asyncHandler(async (req, res) => { 
  const { subscriberId } = req.params;
  if (!subscriberId) {
    return new ApiError(400, "SubscriberId is required");
  }

  const channels = await Subscription.aggregate([
    { $match: { subscriber: subscriberId } },
    {
      $lookup: {
        from: "users",
        localField: "channel",
        foreignField: "_id",
        as: "channelDetails",
        pipeline: [
          {
            $project: {
              fullName: 1,
              avatar: 1
            }
          }
        ]
      }
    },
    {
      $unwind: "$channelDetails"
    },
    {
      $project: {
        _id: 0,
        channelId: "$channelDetails._id",
        channelName: "$channelDetails.fullName",
        channelAvatar: "$channelDetails.avatar"
      }
    }
  ])

  return res.status(200).json(
    new ApiResponse(200, channels, "Subscribed channels fetched successfully")
  )
})