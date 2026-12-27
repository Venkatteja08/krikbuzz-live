import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

function AskAI({ matchId }) {

    const { user } = useAuth();

    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [askedQuestion, setAskedQuestion] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const suggestedQuestions = [
        "What is the current score?",
        "What is the current run rate?",
        "Which over had the most runs?",
        "How many wickets have fallen?"
    ];

    const handleAsk = async (e) => {

        e.preventDefault();

        if (!question.trim() || loading) return;

        setLoading(true);
        setError("");
        setAnswer("");
        setAskedQuestion(question.trim());

        try {

            const data = await apiRequest(
                `/matches/${matchId}/ask`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        question: question.trim()
                    })
                }
            );

            setAnswer(data.answer);
            setQuestion("");

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);
        }
    };

    return (
        <section className="panel ask-ai-panel">

            <div className="panel-header">

                <h2>Ask AI</h2>

                <span className="ai-label">
                    ✦ AI Assistant
                </span>

            </div>

            <p className="ai-description">
                Ask questions about the current match,
                scores, overs and match statistics.
            </p>

            {!user ? (

                <p>
                    <Link to="/login">Login</Link>
                    {" to ask questions about the match."}
                </p>

            ) : (

                <>

                    <div className="suggested-questions">

                        {suggestedQuestions.map(item => (

                            <button
                                key={item}
                                type="button"
                                disabled={loading}
                                onClick={() => setQuestion(item)}
                            >
                                {item}
                            </button>

                        ))}

                    </div>

                    <form onSubmit={handleAsk}>

                        <div className="ask-input-row">

                            <input
                                type="text"
                                aria-label="Ask a match question"
                                placeholder="Ask about the match..."
                                value={question}
                                maxLength={500}
                                disabled={loading}
                                onChange={e =>
                                    setQuestion(e.target.value)
                                }
                                required
                            />

                            <button
                                type="submit"
                                disabled={
                                    loading || !question.trim()
                                }
                            >
                                {loading ? "Thinking..." : "Ask AI"}
                            </button>

                        </div>

                    </form>

                    {askedQuestion && (

                        <div className="ai-question">

                            <strong>You</strong>

                            <p>{askedQuestion}</p>

                        </div>

                    )}

                    {loading && (

                        <p role="status" className="ai-loading">
                            Analyzing match data...
                        </p>

                    )}

                    {answer && (

                        <div className="ai-answer" role="status">

                            <strong>✦ Krikbuzz AI</strong>

                            <p>{answer}</p>

                        </div>

                    )}

                    {error && (

                        <p className="error-message" role="alert">
                            {error}
                        </p>

                    )}

                    <small className="ai-note">
                        Answers are generated using stored
                        simulated match data. Scores may change
                        while an answer is being generated.
                    </small>

                </>

            )}

        </section>
    );
}

export default AskAI;