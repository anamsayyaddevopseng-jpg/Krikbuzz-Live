
import dotenv from "dotenv";
import mongoose from "mongoose";
import Match from "./models/Match.js";

dotenv.config();

async function createDemoMatch() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: "krikbuzz"
    });

    console.log("MongoDB connected!");

    const existingMatch = await Match.findOne({
      isDemo: true
    });

    if (existingMatch) {
      console.log("Demo match already exists!");
      return;
    }

    const match = await Match.create({
      teamA: {
        name: "India",
        shortName: "IND",
        score: 0,
        wickets: 0,
        overs: 0
      },
      teamB: {
        name: "Australia",
        shortName: "AUS",
        score: 0,
        wickets: 0,
        overs: 0
      },
      status: "live",
      venue: "Krikbuzz Demo Stadium",
      description: "India vs Australia - Live Demo Match",
      currentInnings: 1,
      isDemo: true
    });

    console.log("Demo match created successfully!");
    console.log("Match ID:", match._id);

  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

createDemoMatch();
