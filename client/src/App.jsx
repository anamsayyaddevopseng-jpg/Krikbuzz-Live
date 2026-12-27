
import { useEffect, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import Auth from "./Auth";
import "./App.css";

const API = "https://krikbuzz-live-api-93as.onrender.com";

function App() {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  const [predictionLoading, setPredictionLoading] = useState(false);
const [hasPredicted, setHasPredicted] = useState(false);
const [predictionMessage, setPredictionMessage] = useState("");

const [aiCommentary, setAiCommentary] = useState("");
const [aiLoading, setAiLoading] = useState(false);
const [aiError, setAiError] = useState("");
const [aiSource, setAiSource] = useState("");

const [question, setQuestion] = useState("");
const [askAnswer, setAskAnswer] = useState("");
const [askLoading, setAskLoading] = useState(false);
const [askError, setAskError] = useState("");
const [askSource, setAskSource] = useState("");
  

  useEffect(() => {
    const fetchMatch = async () => {
      try {
        const response = await axios.get(`${API}/api/matches`);
        const matches = response.data.matches || [];

        if (matches.length > 0) {
          const currentMatch = matches[0];
          setMatch(currentMatch);

          const ballResponse = await axios.get(
            `${API}/api/matches/${currentMatch._id}/balls`
          );

          setBalls((ballResponse.data.balls || []).reverse());
          const leaderboardResponse = await axios.get(
  `${API}/api/matches/${currentMatch._id}/leaderboard`
);

setLeaderboard(leaderboardResponse.data.leaderboard || []);
        }
      } catch (error) {
        console.error("Error loading match:", error);
      }
    };

    fetchMatch();

    const socket = io(API);

    socket.on("ballUpdate", ({ match, ball }) => {
      setMatch(match);
      setBalls((previous) => [ball, ...previous].slice(0, 20));
    });

    return () => socket.disconnect();
  }, []);

  const handleLogin = (loggedInUser) => {
    localStorage.setItem("user", JSON.stringify(loggedInUser));
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setHasPredicted(false);
    setPredictionMessage("");
  };

  const handlePrediction = async (team) => {
    try {
      setPredictionLoading(true);
      setPredictionMessage("");

      const token = localStorage.getItem("token");
      if (!token) {
        setPredictionMessage("Please login again to submit your prediction.");
        return;
      }

      const response = await axios.post(
        `${API}/api/matches/${match._id}/predictions`,
        { predictedWinner: team },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        setHasPredicted(true);
        setPredictionMessage("Your prediction has been submitted successfully!");
      }

    } catch (error) {
      if (error.response?.status === 409) {
        setHasPredicted(true);
        setPredictionMessage("You have already predicted for this match.");
      } else if (error.response?.status === 401) {
        setPredictionMessage("Session expired. Please logout and login again.");
      } else {
        setPredictionMessage(
          error.response?.data?.message || "Prediction submission failed."
        );
      }
    } finally {
      setPredictionLoading(false);
    }
  };

const handleAICommentary = async () => {
  try {
    setAiLoading(true);
    setAiError("");
    setAiCommentary("");
    setAiSource("");

    const token = localStorage.getItem("token");

    const response = await axios.post(
      `${API}/api/matches/${match._id}/ai-commentary`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (response.data.success) {
      setAiCommentary(response.data.commentary);
      setAiSource(response.data.source);
    }

  } catch (error) {
    setAiError(
      error.response?.data?.message ||
      "Unable to generate AI commentary. Please try again."
    );
  } finally {
    setAiLoading(false);
  }
};


// ASK THE MATCH FUNCTION
const handleAskMatch = async () => {
  if (!question.trim()) {
    setAskError("Please enter a question.");
    return;
  }

  if (!match?._id) {
    setAskError("Match information is not available.");
    return;
  }

  setAskLoading(true);
  setAskError("");
  setAskAnswer("");
  setAskSource("");

  try {
    const token = localStorage.getItem("token");

    const response = await axios.post(
      `${API}/api/matches/${match._id}/ask`,
      {
        question: question.trim()
      },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    setAskAnswer(response.data.answer);
    setAskSource(response.data.source);

  } catch (error) {
    setAskError(
      error.response?.data?.message ||
      "Unable to answer your question. Please try again."
    );
  } finally {
    setAskLoading(false);
  }
};

  if (!user) {
    return <Auth onLogin={handleLogin} />;
  }

  if (!match) {
    return <h2>Loading Krikbuzz Live...</h2>;
  }

  return (
    <div className="app">
      <header className="header">
        <h1>🏏 Krikbuzz Live</h1>

        <div className="header-actions">
          <span>Welcome, {user.name}</span>
          <span className="live">● LIVE</span>

          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard">
        <h2>
          {match.teamA.name} vs {match.teamB.name}
        </h2>

        <p className="venue">{match.venue}</p>

        <div className="score-card">
          <div>
            <h3>{match.teamA.name}</h3>
            <h1>{match.teamA.score}/{match.teamA.wickets}</h1>
            <p>Overs: {match.teamA.overs}</p>
            <small>Batting</small>
          </div>

          <div className="vs">VS</div>

          <div>
            <h3>{match.teamB.name}</h3>
            <h1>{match.teamB.score}/{match.teamB.wickets}</h1>
            <p>Overs: {match.teamB.overs}</p>
            <small>Yet to bat</small>
          </div>
        </div>

        {/* MATCH PREDICTION SECTION */}
        <section className="prediction-section">
          <h2>🏆 Who Will Win This Match?</h2>

          <p>Select your predicted winning team.</p>

          <div className="prediction-buttons">
            <button
              className="prediction-button india-button"
              onClick={() => handlePrediction("teamA")}
              disabled={predictionLoading || hasPredicted}
            >
              🇮🇳 Predict India
            </button>

            <button
              className="prediction-button australia-button"
              onClick={() => handlePrediction("teamB")}
              disabled={predictionLoading || hasPredicted}
            >
              🇦🇺 Predict Australia
            </button>
          </div>

          {predictionLoading && (
            <p className="prediction-message">Submitting prediction...</p>
          )}

          {predictionMessage && (
            <p className="prediction-message">{predictionMessage}</p>
          )}
        </section>
        
{/* LEADERBOARD SECTION */}
<section className="leaderboard-section">
  <h2>🏆 Prediction Leaderboard</h2>

  {leaderboard.length === 0 ? (
    <p>No predictions submitted yet.</p>
  ) : (
    <div className="leaderboard-list">
      {leaderboard.map((item, index) => (
        <div className="leaderboard-item" key={item._id}>
          <strong>#{index + 1}</strong>

          <span>{item.user?.name || "Unknown User"}</span>

          <b>
            {item.predictedWinner === "teamA"
              ? "🇮🇳 India"
              : "🇦🇺 Australia"}
          </b>

          <span>{item.points} points</span>
        </div>
      ))}
    </div>
  )}
</section>

{/* AI COMMENTARY SECTION */}
<section className="ai-commentary-section">
  <h2>🤖 AI Cricket Commentary</h2>

  <p>Get intelligent AI-generated match commentary.</p>

  <button
    className="ai-commentary-button"
    onClick={handleAICommentary}
    disabled={aiLoading}
  >
    {aiLoading ? "Generating..." : "✨ Generate AI Commentary"}
  </button>

  {aiCommentary && (
  <div className="ai-commentary-result">

    <strong>
      {aiSource === "gemini"
        ? "🤖 Gemini AI Commentary"
        : "🏏 Automatic Fallback Commentary"}
    </strong>

    <p>{aiCommentary}</p>

  </div>
)}

  {aiError && (
    <p className="ai-error">{aiError}</p>
  )}
</section>

<div className="ask-match-section">
  <h2>💬 Ask the Match</h2>

  <p>
    Have a question about the live match? Ask our AI assistant!
  </p>

  <input
    type="text"
    placeholder="Example: What is the current score?"
    value={question}
    onChange={(e) => setQuestion(e.target.value)}
    maxLength={300}
  />

  <button
    onClick={handleAskMatch}
    disabled={askLoading}
  >
    {askLoading ? "Getting Answer..." : "Ask Question"}
  </button>

  {askError && (
    <p className="ask-error">{askError}</p>
  )}

  {askAnswer && (
    <div className="ask-answer">
      <strong>
        {askSource === "gemini"
          ? "🤖 Gemini AI Answer"
          : "🏏 Automatic Match Answer"}
      </strong>

      <p>{askAnswer}</p>
    </div>
  )}
</div>
        <section className="commentary">
          <h2>Ball-by-Ball Commentary</h2>

          {balls.length === 0 ? (
            <p>Waiting for the first ball...</p>
          ) : (
            balls.map((ball) => (
              <div className="ball" key={ball._id}>
                <strong>{ball.over}.{ball.ballNumber}</strong>
                <span>{ball.commentary}</span>
                <b>{ball.runs} runs</b>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
