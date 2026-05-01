import { Playlist } from "../models/Playlist.model.js";
import { asyncHandler } from '../utils/asyncHandler.js'
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Types } from "mongoose";


export const createPlaylist = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  if (!name || !description) {
    new ApiError(400, "Name and description are required");
  }

  const playlist = await Playlist.create({
    name,
    description,
    owner: req.user._id
  })

  if (!playlist) {
    return new ApiError(500, "Internal server error occured while creating a playlist")
  }

  return res.status(201).json(
    new ApiResponse(201, playlist, "Playlist created successfully")
  );
})

export const getUserPlaylists = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  
  if (!userId) {
    return new ApiError(400, "UserId is required");
  }

  const playlists = await Playlist.find({
    owner: userId
  });

  if (!playlists) {
    return new ApiError(400, "Playlists not found")
  }

  return res.status(200).json(
    new ApiResponse(201, playlists, "Playlists fetched successfully")
  );

})

export const getPlaylistById = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  const { page = 1, limit = 10 } = req.query;
  
  if (!playlistId) {
    return new ApiError(400, "PlaylistId is required")
  }
  
  const options = {
    page, limit
  }

  const aggregate = Playlist.aggregate([
    {
      $match: { _id: new Types.ObjectId(playlistId) }
    }, {
      $lookup: {
        from: "videos",
        localField: "videos",
        foreignField: "_id",
        as: "videosData",
        pipeline: [
          {
            $project: {
              title: 1,
              thumbnail: 1,
              duration: 1,
              owner: 1,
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
                    avatar: 1
                  }
                }
              ]
            }
          }, {
            $addFields: {
              owner: { $first: "$owner" }
            }
          }
        ]
      }
    }, {
      $addFields: {
        videos: {
          $map: {
            input: "$videos",
            as: "videoId",
            in: {
              $arrayElemAt: [
                {
                  $filter: {
                    input: "$videosData",
                    as: "video",
                    cond: {
                      $eq: ["$$video._id", "$$videoId"]
                    }
                  }
                },
                0
              ]
            }
          }
        }
      }
    },
    {
      $project: {
        videosData: 0
      }
    }
  ]);

  const playlist = await Playlist.aggregatePaginate(aggregate, options);

  if (!playlist) { 
    return new ApiError(404, "No playlist found associated with the playlistId");
  }

  return res.status(200).json(
    new ApiResponse(200, playlist, "Playlist fetched successfully")
  );
})

export const addVideoToPlaylist = asyncHandler(async (req, res) => {
  const { playlistId, videoId } = req.params;

  if (!playlistId || !videoId) {
    return new ApiError(400, "Playlist and Video Ids are required")
  }

  const playlist = await Playlist.findOne({
    _id: playlistId,
    owner: req.user._id
  });

  if (!playlist) {
    return new ApiError(404, "No playlist found associated with the playlistId and current User");
  }

  playlist.videos.push(videoId);
  await playlist.save();

  return res.status(201).json(
    new ApiResponse(201, playlist, "Video added successfully")
  );
})

export const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
  const { playlistId, videoId } = req.params;

  if (!playlistId || !videoId) { 
    return new ApiError(400, "Playlist and Video Ids are required")
  }

  const playlist = await Playlist.findOne({
    _id: playlistId,
    owner: req.user._id
  })

  if (!playlist) {
    return new ApiError(404, "No playlist found associated with the playlistId and current User");
  }

  playlist.videos = playlist.videos.filter(id => id.toString() !== videoId);
  await playlist.save();
  
  return res.status(200).json(
    new ApiResponse(200, playlist, "Video removed successfully")
  );
})

export const deletePlaylist = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  if (!playlistId) { 
    return new ApiError(400, "PlaylistId is required")
  }

  const playlist = await Playlist.findOneAndDelete({
    _id: playlistId,
    owner: req.user._id
  }, { returnDocument: "after" });

  if (!playlist) {
    return new ApiError(404, "No playlist found associated with the playlistId and current User");
  }

  return res.status(200).json(
    new ApiResponse(200, playlist, "Playlist deleted successfully")
  )

})

export const updatePlaylist = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  const { name, description } = req.body;

  if (!playlistId) {
    return new ApiError(400, "PlaylistId is required")
  }

  if (!name || !description) {
    return new ApiError(400, "Playlist name and description are required")
  }

  const playlist = await Playlist.findOneAndUpdate(
    { _id: playlistId, owner: req.user._id },
    { name, description },
    { returnDocument: "after" }
  );

  if (!playlist) {
    return new ApiError(404, "No playlist found associated with the playlistId and current User");
  }

  return res.status(200).json(
    new ApiResponse(200, playlist, "Playlist updated successfully")
  );
});