import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

function Prediction({ match, balls }) {

    const { user } = useAuth();

    const [bucket, setBucket] = useState("");
    const [loading, setLoading] = useState(false);
    const [feedback, setFeedback] = useState(null);

    const buckets = ["0-5", "6-10", "11+"];

    const currentOver = Math.floor(match.legalBalls / 6);

    const overStarted = balls.some(ball =>
        ball.cycle === match.cycle &&
        ball.innings === match.innings &&
        ball.over === currentOver
    );

    const predictionOver = overStarted
        ? currentOver + 1
        : currentOver;

    const predictionKey =
        `${match.cycle}-${match.innings}-${predictionOver}`;

    const predictionAvailable =
        match.status === "live" &&
        match.wickets < 10 &&
        predictionOver < match.totalOvers;

    const currentFeedback =
        feedback?.key === predictionKey ? feedback : null;

    const handlePrediction = async () => {

        if (!bucket || loading || !predictionAvailable) {
            return;
        }

        setLoading(true);
        setFeedback(null);

        try {

            await apiRequest(
                `/matches/${match.matchId}/predictions`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        innings: match.innings,
                        over: predictionOver,
                        bucket
                    })
                }
            );

            setFeedback({
                key: predictionKey,
                success: true,
                message: "Prediction submitted successfully!"
            });

            setBucket("");

        } catch (error) {

            setFeedback({
                key: predictionKey,
                success: false,
                message: error.message
            });

        } finally {

            setLoading(false);
        }
    };

    return (
        <section className="panel prediction-panel">

            <div className="panel-header">
                <h2>Predict the Over</h2>
            </div>

            {!user ? (

                <p>
                    <Link to="/login">Login</Link>
                    {" to participate in predictions."}
                </p>

            ) : user.role !== "fan" ? (

                <p>Predictions are available only for fans.</p>

            ) : !predictionAvailable ? (

                <p>
                    No upcoming over available.
                    Wait for the next innings or match.
                </p>

            ) : (

                <>

                    <p className="prediction-question">
                        How many runs will be scored in
                        Over {predictionOver + 1}?
                    </p>

                    <p className="prediction-innings">
                        {match.battingTeam} · Innings {match.innings}
                    </p>

                    <div className="prediction-options">

                        {buckets.map(option => (

                            <button
                                key={option}
                                type="button"
                                className={
                                    `prediction-option ${
                                        bucket === option
                                            ? "selected"
                                            : ""
                                    }`
                                }
                                aria-pressed={bucket === option}
                                onClick={() => setBucket(option)}
                                disabled={
                                    loading ||
                                    currentFeedback?.success
                                }
                            >
                                <strong>{option}</strong>
                                <span>Runs</span>
                            </button>

                        ))}

                    </div>

                    <button
                        className="prediction-submit"
                        onClick={handlePrediction}
                        disabled={
                            !bucket ||
                            loading ||
                            currentFeedback?.success
                        }
                    >
                        {loading
                            ? "Submitting..."
                            : currentFeedback?.success
                            ? "Prediction submitted"
                            : "Submit Prediction"}
                    </button>

                    {currentFeedback && (

                        <p
                            role="status"
                            className={
                                currentFeedback.success
                                    ? "prediction-success"
                                    : "error-message"
                            }
                        >
                            {currentFeedback.message}
                        </p>

                    )}

                </>

            )}

        </section>
    );
}

export default Prediction;