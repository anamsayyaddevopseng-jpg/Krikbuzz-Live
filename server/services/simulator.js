import Match from "../models/Match.js";
import Ball from "../models/Ball.js";

const possibleRuns = [0, 0, 1, 1, 2, 2, 3, 4, 4, 6];

const MAX_OVERS = 20;
const MAX_WICKETS = 10;

export async function simulateBall(io) {
  try {
    const match = await Match.findOne({
  isDemo: true
});

if (!match) return;

// Restart completed demo match
if (match.status === "completed") {
  match.teamA.score = 0;
  match.teamA.wickets = 0;
  match.teamA.overs = 0;

  match.teamB.score = 0;
  match.teamB.wickets = 0;
  match.teamB.overs = 0;

  match.currentInnings = 1;
  match.status = "live";

  await Ball.deleteMany({ match: match._id });
  await match.save();

  console.log("Demo match restarted successfully!");
  return;
}

    // RESET OLD INVALID DEMO MATCH
    if (match.teamA.overs > MAX_OVERS) {
      match.teamA.score = 0;
      match.teamA.wickets = 0;
      match.teamA.overs = 0;

      match.teamB.score = 0;
      match.teamB.wickets = 0;
      match.teamB.overs = 0;

      match.currentInnings = 1;

      await Ball.deleteMany({ match: match._id });
      await match.save();

      console.log("Demo match reset successfully!");
    }

    const innings = match.currentInnings || 1;

    const battingTeam =
      innings === 1 ? match.teamA : match.teamB;

    // Count balls already bowled in this innings
    const ballsBowled = await Ball.countDocuments({
      match: match._id,
      innings
    });

    // Check if innings is already complete
    if (
      ballsBowled >= MAX_OVERS * 6 ||
      battingTeam.wickets >= MAX_WICKETS
    ) {
      if (innings === 1) {
        match.currentInnings = 2;
        await match.save();

        console.log("India innings completed. Australia batting!");

      } else {
        match.status = "completed";
        await match.save();

        console.log("Match completed!");
      }

      return;
    }

    // Calculate current over and ball
    const over = Math.floor(ballsBowled / 6);
    const ballNumber = (ballsBowled % 6) + 1;

    // Generate random runs
    const isWicket =
      battingTeam.wickets < MAX_WICKETS &&
      Math.random() < 0.07;

    const runs = isWicket
      ? 0
      : possibleRuns[
          Math.floor(Math.random() * possibleRuns.length)
        ];

    // Generate commentary
    let commentary;

    if (isWicket) {
      commentary = "OUT! Demo Batter is dismissed!";
    } else if (runs === 0) {
      commentary = "Dot ball! No runs scored.";
    } else if (runs === 4) {
      commentary = "FOUR! Beautiful boundary!";
    } else if (runs === 6) {
      commentary = "SIX! What a powerful shot!";
    } else {
      commentary = `Demo Batter scores ${runs} run(s)!`;
    }

    // Save ball in database
    const ball = await Ball.create({
      match: match._id,
      innings,
      over,
      ballNumber,
      batsman: "Demo Batter",
      bowler: "Demo Bowler",
      runs,
      isWicket,
      commentary
    });

    // Update batting team score
    battingTeam.score += runs;

    if (isWicket) {
      battingTeam.wickets += 1;
    }

    // Update overs
    const totalBalls = ballsBowled + 1;

    battingTeam.overs =
      Math.floor(totalBalls / 6) +
      (totalBalls % 6) / 10;

    // Check innings completion
    const inningsCompleted =
      totalBalls >= MAX_OVERS * 6 ||
      battingTeam.wickets >= MAX_WICKETS;

    if (inningsCompleted) {
      if (innings === 1) {
        match.currentInnings = 2;
        console.log("India innings completed. Australia batting!");
      } else {
        match.status = "completed";
        console.log("Match completed!");
      }
    }

    await match.save();

    // Send live update to connected users
    io.emit("ballUpdate", {
      match,
      ball
    });

    console.log(
      `Innings ${innings} | Over ${over}.${ballNumber} | ${runs} runs`
    );

  } catch (error) {
    console.error("Simulator error:", error.message);
  }
}
