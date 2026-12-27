
import { GoogleGenAI } from "@google/genai";

export async function generateMatchCommentary(match, ball) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("Gemini API key is missing.");
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    const battingTeam =
      ball.innings === 1 ? match.teamA : match.teamB;

    let eventType = "Normal delivery";

    if (ball.isWicket) {
      eventType = "WICKET";
    } else if (ball.runs === 6) {
      eventType = "SIX";
    } else if (ball.runs === 4) {
      eventType = "FOUR";
    } else if (ball.runs === 0) {
      eventType = "DOT BALL";
    }

    const prompt = `
You are a professional cricket commentator.

Generate two complete sentences about this delivery.

Match: ${match.teamA.name} vs ${match.teamB.name}
Batting team: ${battingTeam.name}
Over: ${ball.over + 1}.${ball.ballNumber}
Runs: ${ball.runs}
Wicket: ${ball.isWicket ? "Yes" : "No"}
Event: ${eventType}
Score: ${battingTeam.score}/${battingTeam.wickets}
Overs: ${battingTeam.overs}
Match status: ${match.status}

Rules:
- Describe only the latest delivery.
- A wicket does not mean the match is over.
- Announce match completion only if status is completed.
- Never invent player names or events.
- Return two complete sentences.
- End with punctuation.
- Return only commentary.
`;

    let response;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            temperature: 0.3,
            maxOutputTokens: 200
          }
        });

        break;

      } catch (error) {
        const message = String(error.message || error);

        const temporary =
          message.includes("503") ||
          message.includes("UNAVAILABLE");

        if (!temporary || attempt === 3) {
          throw error;
        }

        console.log(`Gemini retry ${attempt}/2`);

        await new Promise(resolve =>
          setTimeout(resolve, attempt * 2000)
        );
      }
    }

    const commentary = response?.text?.trim();

    if (
      commentary &&
      /[.!?]$/.test(commentary)
    ) {
      return {
  commentary,
  source: "gemini"
};
    }

    throw new Error("Gemini returned incomplete commentary.");

  } catch (error) {
    const message = String(error.message || error);

    console.error("Gemini commentary error:", message);

    const temporary =
      message.includes("503") ||
      message.includes("UNAVAILABLE") ||
      message.includes("incomplete commentary");

    if (!temporary) {
      throw error;
    }

    console.log("Using fallback cricket commentary.");

    if (ball.isWicket) {
      return {
  commentary: "WICKET! A batter has been dismissed. The batting team loses a wicket.",
  source: "fallback"
};
    }

    if (ball.runs === 6) {
      return {
  commentary: "SIX! A powerful shot sends the ball over the boundary. Six runs added!",
  source: "fallback"
};
    }

    if (ball.runs === 4) {
      return {
  commentary: "FOUR! A beautiful boundary. Four runs added to the batting team's score!",
  source: "fallback"
};
    }

    if (ball.runs === 0) {
      return {
  commentary: "Dot ball! No runs scored on this delivery. The bowler keeps the pressure on.",
  source: "fallback"
};
    }

return {
  commentary: `${ball.runs} runs scored! The batting team adds valuable runs to its total.`,
  source: "fallback"
};  }
}

export async function askMatchQuestion(match, question, latestBall) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("Gemini API key is missing.");
    }

    const battingTeam =
      match.currentInnings === 1
        ? match.teamA
        : match.teamB;

    const prompt = `
You are Krikbuzz Live, a cricket match assistant.

Current match:
${match.teamA.name}: ${match.teamA.score}/${match.teamA.wickets}
${match.teamB.name}: ${match.teamB.score}/${match.teamB.wickets}

Currently batting: ${battingTeam.name}
Overs: ${battingTeam.overs}
Match status: ${match.status}

Latest ball:
${latestBall
  ? `${latestBall.runs} runs, wicket: ${latestBall.isWicket}`
  : "No ball available"}

Fan question: ${question}

Rules:
- Answer the fan's question clearly.
- Use only the match information provided.
- Never invent player names, scores, or events.
- If information is unavailable, say so.
- Keep the answer short and easy to understand.
`;

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        temperature: 0.3,
        maxOutputTokens: 200
      }
    });

    const answer = response?.text?.trim();

    if (!answer) {
      throw new Error("Gemini returned an empty answer.");
    }

    return {
      answer,
      source: "gemini"
    };

  } catch (error) {
    console.error("Ask Match Gemini error:", error.message);

    const battingTeam =
      match.currentInnings === 1
        ? match.teamA
        : match.teamB;

    const questionText = question.toLowerCase();

    let answer =
      "AI is temporarily unavailable. Please try asking your question again.";

    if (
      questionText.includes("score") ||
      questionText.includes("runs")
    ) {
      answer =
        `${battingTeam.name} is currently at ${battingTeam.score}/${battingTeam.wickets} in ${battingTeam.overs} overs.`;
    } else if (questionText.includes("wicket")) {
      answer =
        `${battingTeam.name} has lost ${battingTeam.wickets} wicket(s).`;
    } else if (
      questionText.includes("batting") ||
      questionText.includes("who is playing")
    ) {
      answer =
        `${battingTeam.name} is currently batting.`;
    } else if (
      questionText.includes("last ball") ||
      questionText.includes("last delivery")
    ) {
      answer = latestBall
        ? `The last ball scored ${latestBall.runs} run(s). ${
            latestBall.isWicket ? "A wicket also fell." : "No wicket fell."
          }`
        : "No ball information is available yet.";
    }

    return {
      answer,
      source: "fallback"
    };
  }
}