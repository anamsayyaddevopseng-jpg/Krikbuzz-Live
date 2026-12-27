
import mongoose from "mongoose";

const matchSchema = new mongoose.Schema(
  {
    teamA: {
      name: {
        type: String,
        required: true
      },
      shortName: {
        type: String,
        required: true
      },
      score: {
        type: Number,
        default: 0
      },
      wickets: {
        type: Number,
        default: 0
      },
      overs: {
        type: Number,
        default: 0
      }
    },

    teamB: {
      name: {
        type: String,
        required: true
      },
      shortName: {
        type: String,
        required: true
      },
      score: {
        type: Number,
        default: 0
      },
      wickets: {
        type: Number,
        default: 0
      },
      overs: {
        type: Number,
        default: 0
      }
    },

    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming"
    },

    venue: {
      type: String,
      default: "Demo Cricket Stadium"
    },

    description: {
      type: String,
      default: ""
    },

    currentInnings: {
      type: Number,
      default: 1
    },

    isDemo: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

const Match = mongoose.model("Match", matchSchema);

export default Match;
