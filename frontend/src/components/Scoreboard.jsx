function Scoreboard({ match, balls, connectionStatus }) {

    const overs =
        `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;

    const runRate = match.legalBalls > 0
        ? (match.runs * 6 / match.legalBalls).toFixed(2)
        : "0.00";

    // NEW: Chase calculations

    const remainingBalls = Math.max(
        0,
        match.totalOvers * 6 - match.legalBalls
    );

    const requiredRuns = match.target != null
        ? Math.max(0, match.target - match.runs)
        : 0;

    const requiredRunRate = remainingBalls > 0
        ? (requiredRuns * 6 / remainingBalls).toFixed(2)
        : null;

    const currentInningsBalls = balls.filter(ball =>
        ball.cycle === match.cycle &&
        ball.innings === match.innings
    );

    const latestBall = currentInningsBalls.at(-1);

    const currentOverBalls = latestBall
        ? currentInningsBalls.filter(ball =>
            ball.over === latestBall.over
        )
        : [];

    const getBallLabel = (ball) => {

        if (ball.isWicket) return "W";
        if (ball.extraType === "wide") return "Wd";
        if (ball.extraType === "no-ball") return "Nb";

        return ball.runs;
    };

    const getBallClass = (ball) => {

        if (ball.isWicket) return "ball-wicket";
        if (!ball.isLegal) return "ball-extra";

        if (ball.runs === 4 || ball.runs === 6) {
            return "ball-boundary";
        }

        return "ball-normal";
    };

    return (
        <section className="scoreboard">

            <div className="scoreboard-header">

                <span>
                    Demo Match · {match.totalOvers} Overs
                </span>

                <span
                    className={`connection ${connectionStatus}`}
                    role="status"
                >
                    ● {connectionStatus}
                </span>

            </div>

            <h2>
                {match.teamA} vs {match.teamB}
            </h2>

            {/* NEW: First innings score */}

            {match.innings === 2 && (

                <div className="first-innings-score">

                    <span>{match.bowlingTeam}</span>

                    <strong>
                        {match.firstInningsRuns} runs
                    </strong>

                </div>

            )}

            <p className="batting-team">

                {match.battingTeam === "India" ? "🇮🇳" : "🇦🇺"}

                {" "}{match.battingTeam}

            </p>

            <div className="score-line">

                <strong>
                    {match.runs}/{match.wickets}
                </strong>

                <span>({overs} overs)</span>

            </div>

            {/* NEW: Chase information */}

            {match.innings === 2 &&
             match.status === "live" &&
             match.target != null && (

                <div className="chase-info">

                    {match.battingTeam} need {requiredRuns} runs
                    from {remainingBalls} balls

                </div>

            )}

            {/* NEW: Match result */}

            {match.status === "completed" && (

                <div className="match-result" role="status">

                    🏆 {match.result}

                </div>

            )}

            <div className="match-stats">

                <div>
                    <span>CRR</span>
                    <strong>{runRate}</strong>
                </div>

                <div>
                    <span>Innings</span>
                    <strong>{match.innings}</strong>
                </div>

                <div>
                    <span>Cycle</span>
                    <strong>{match.cycle}</strong>
                </div>

                {/* NEW: Second innings statistics */}

                {match.innings === 2 && (

                    <>

                        <div>
                            <span>Target</span>
                            <strong>{match.target ?? "—"}</strong>
                        </div>

                        <div>
                            <span>RRR</span>
                            <strong>
                                {match.status === "live"
                                    ? requiredRunRate ?? "—"
                                    : "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Balls Left</span>
                            <strong>{remainingBalls}</strong>
                        </div>

                    </>

                )}

            </div>

            <div className="current-over">

                <p>
                    {latestBall
                        ? `Over ${latestBall.over + 1}`
                        : "Waiting for first delivery"}
                </p>

                <div className="ball-list">

                    {currentOverBalls.map(ball => (

                        <span
                            key={ball.seq}
                            className={
                                `ball-circle ${getBallClass(ball)}`
                            }
                            aria-label={
                                ball.isWicket
                                    ? "Wicket"
                                    : !ball.isLegal
                                    ? ball.extraType
                                    : `${ball.runs} runs`
                            }
                        >
                            {getBallLabel(ball)}
                        </span>

                    ))}

                </div>

            </div>

        </section>
    );
}

export default Scoreboard;