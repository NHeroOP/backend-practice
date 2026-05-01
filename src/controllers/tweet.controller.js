import { Types, isValidObjectId } from "mongoose";
import { Tweet } from "../models/Tweet.model.js";
import { User } from "../models/User.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createTweet = asyncHandler(async (req, res) => {
  const { content } = req.body;
  
  if (!content) {
    return new ApiError(400, "Tweet content is required");
  }

  const tweet = await Tweet.create({
    content,
    owner: req.user._id
  })

  if (!tweet) { 
    return new ApiError(500, "Internal error occured while creating a tweet")
  }

  return res.status(201).json(
    new ApiResponse(201, tweet, "Tweet created successfully")
  );
})

export const getUserTweets = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  if (!userId) {
    return new ApiError(400, "UserId is required");
  }

  if (!isValidObjectId(userId)) {
    return new ApiError(400, "Invalid userId");
  }

  const aggregate = Tweet.aggregate([
    {
      $match: { owner: new ypes.ObjectId(userId) }
    }, {
      $lookup: {
        from: "likes",
        let: { tweetId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $eq: ["$tweet", "$$tweetId"]
              }
            }
          }, {
            $count: "count"
          }
        ],
        as: "likesCountArr"
      }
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
      $addFields: {
        owner: { $first: "$owner" },
        likesCount: {
          $ifNull: [
            { $arrayElemAt: ["$likesCountArr.count", 0] }, 0   
        ]},
      }
    }
  ])
  const options = {
    page, limit
  }

  const tweets = await Tweet.aggregatePaginate(aggregate, options)

  if (!tweets) {
    return new ApiError(404, "No tweets found associated with the userId");
  }

  return res.status(200).json(
    new ApiResponse(200, tweets, "Tweets fetched successfully")
  );
})

export const updateTweet = asyncHandler(async (req, res) => {
  const { tweetId } = req.params;
  if (!tweetId) {
    return new ApiError(400, "TweetId is required");
  }

  if (!isValidObjectId(tweetId)) {
    return new ApiError(400, "Invalid tweetId");
  }
  
  const { content } = req.body;
  if (!content) {
    return new ApiError(400, "Updated tweet content is required");
  }

  const tweet = await Tweet.findOneAndUpdate(
    { _id: tweetId, owner: req.user._id },
    { content },
    { returnDocument: "after" }
  );

  if (!tweet) {
    return new ApiError(404, "No tweet found associated with the tweetId for the current user");
  }

  return res.status(200).json(
    new ApiResponse(200, tweet, "Tweet updated successfully")
  );
})

export const deleteTweet = asyncHandler(async (req, res) => {
  const { tweetId } = req.params;

  if (!tweetId) {
    return new ApiError(400, "TweetId is required");
  }

  if (!isValidObjectId(tweetId)) {
    return new ApiError(400, "Invalid tweetId");
  }

  const deletedTweet = await Tweet.findOneAndDelete({
    _id: tweetId,
    owner: req.user._id
  });

  if (!deletedTweet) {
    return new ApiError(404, "No tweet found associated with the tweetId for the current user");
  }

  return res.status(200).json(
    new ApiResponse(200, deletedTweet, "Tweet deleted successfully")
  );
})
