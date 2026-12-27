
import mongoose from "mongoose";

const ballSchema = new mongoose.Schema(
  {
    match: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      required: true
    },

    innings: {
      type: Number,
      default: 1
    },

    over: {
      type: Number,
      required: true
    },

    ballNumber: {
      type: Number,
      required: true
    },

    batsman: {
      type: String,
      default: ""
    },

    bowler: {
      type: String,
      default: ""
    },

    runs: {
      type: Number,
      default: 0
    },

    extras: {
      type: Number,
      default: 0
    },

    extraType: {
      type: String,
      enum: ["none", "wide", "no-ball", "bye", "leg-bye"],
      default: "none"
    },

    isWicket: {
      type: Boolean,
      default: false
    },

    wicketType: {
      type: String,
      default: ""
    },

    commentary: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

const Ball =
  mongoose.models.Ball || mongoose.model("Ball", ballSchema);

export default Ball;
