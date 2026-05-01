import { Comment } from "../models/Comment.model.js";
import { asyncHandler } from '../utils/asyncHandler.js'
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Types } from "mongoose";

export const getVideoComments = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const aggregate = Comment.aggregate([
    {
      $match: { video: new Types.ObjectId(videoId) }
    }, {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "owner",
        pipeline: [
          {
            $project: {
              name: 1
            }
          }
        ]
      }
    }, {
      $lookup: {
        from: "likes",
        let: { commentId: "$_id"},
        pipeline: [
          {
            $match: { 
              $expr: {
                $eq: ["$comment", "$$commentId"]
              }
            }
          }, {
            $count: "count"
          }
        ],
        as: "likesCountArr"
      }
    }, {
      addFields: {
        owner: { $first: "$owner.name" },
        likesCount: {
          $ifNull: [
            { $arrayElemAt: ["$likesCountArr.count", 0] }, 0   
        ]},
      }
    }
  ]);

  const options = {
    page, limit
  }

  const comments = await Comment.aggregatePaginate(aggregate, options);

  return res.status(200).json(
    new ApiResponse(200, comments, "Comments fetched successfully")
  )

})

export const addComment = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  if (!videoId) {
    return new ApiError(400, "VideoId is required");
  }

  const { content } = req.body;
  if (!content) {
    return new ApiError(400, "Comment content is required");
  }

  const comment = await Comment.create({
    content,
    video: videoId, 
    owner: req.user._id
  })

  if (!comment) {
    return new ApiError(500, "Internal error occured while creating a comment")
  }

  return res.status(201).json(
    new ApiResponse(201, comment, "Comment created successfully") 
  )
})

export const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  if (!commentId) {
    return new ApiError(400, "CommentId is required")
  }

  const { content } = req.body;
  if (!content) {
    return new ApiError(400, "Updated comment content is required");
  }

  const comment = await Comment.findOne({
    _id: commentId,
    owner: req.user._id
  });

  if (!comment) {
    return new ApiError(400, "No comment found associated to the current user or commentId");
  }

  comment.content = content;
  comment.save();

  return res.status(200).json(
    new ApiResponse(200, comment, "Comment updated successfully")
  );

})

export const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  if (!commentId){
    return new ApiError(400, "CommentId is required")
  }

  const comment = await Comment.findOneAndDelete({
    _id: commentId,
    owner: req.user._id
  })

  if (!comment) {
    return new ApiError(400, "No comment found associated to the current user or commentId");
  }

  return res.status(200).json(
    new ApiResponse(200, comment, "Comment deleted successfully")
  );
})