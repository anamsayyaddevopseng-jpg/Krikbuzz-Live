
import express from "express";
import mongoose from "mongoose";
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";
import Prediction from "../models/Prediction.js";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  generateMatchCommentary,
  askMatchQuestion
} from "../services/aiService.js";

const router = express.Router();

// GET ALL MATCHES
router.get("/", async (req, res) => {
  try {
    const matches = await Match.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      count: matches.length,
      matches
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch matches"
    });
  }
});

// GET BALL-BY-BALL DETAILS
router.get("/:id/balls", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID"
      });
    }

    const match = await Match.findById(id);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found"
      });
    }

    const balls = await Ball.find({ match: id })
      .sort({ innings: 1, over: 1, ballNumber: 1 });

    res.json({
      success: true,
      count: balls.length,
      balls
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch ball details"
    });
  }
});


// SUBMIT MATCH PREDICTION
router.post("/:id/predictions", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { predictedWinner } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID"
      });
    }

    if (!["teamA", "teamB"].includes(predictedWinner)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid winning team"
      });
    }

    const match = await Match.findById(id);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found"
      });
    }

    const prediction = await Prediction.create({
      user: req.user.id,
      match: id,
      predictedWinner
    });

    res.status(201).json({
      success: true,
      message: "Prediction submitted successfully!",
      prediction
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already predicted for this match"
      });
    }

    res.status(500).json({
      success: false,
      message: "Prediction submission failed"
    });
  }
});

// GET MATCH LEADERBOARD
router.get("/:id/leaderboard", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID"
      });
    }

    const leaderboard = await Prediction.find({ match: id })
      .populate("user", "name")
      .sort({ points: -1, createdAt: 1 });

    res.json({
      success: true,
      leaderboard
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch leaderboard"
    });
  }
});


// GENERATE AI MATCH COMMENTARY
router.post("/:id/ai-commentary", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID"
      });
    }

    const match = await Match.findById(id);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found"
      });
    }

    const latestBall = await Ball.findOne({ match: id })
      .sort({ createdAt: -1 });

    if (!latestBall) {
      return res.status(404).json({
        success: false,
        message: "No ball available for commentary"
      });
    }

    const result = await generateMatchCommentary(match, latestBall);

    res.json({
  success: true,
  message: "AI commentary generated successfully!",
  commentary: result.commentary,
  source: result.source
});

  } catch (error) {
    console.error("AI commentary route error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to generate AI commentary"
    });
  }
});

router.post("/:id/ask", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { question } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID"
      });
    }

    if (!question || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question."
      });
    }

    if (question.length > 300) {
      return res.status(400).json({
        success: false,
        message: "Question must be under 300 characters."
      });
    }

    const match = await Match.findById(id);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found"
      });
    }

    const latestBall = await Ball.findOne({
      match: id
    }).sort({ createdAt: -1 });

    const result = await askMatchQuestion(
      match,
      question.trim(),
      latestBall
    );

    res.json({
      success: true,
      answer: result.answer,
      source: result.source
    });

  } catch (error) {
    console.error("Ask Match route error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to answer your question."
    });
  }
});

export default router;
