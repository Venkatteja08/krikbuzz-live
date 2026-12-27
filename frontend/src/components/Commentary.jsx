function Commentary({ balls, match }) {

    const recentBalls = balls.filter(ball =>
        ball.cycle === match.cycle
    ).slice(-30).reverse();

    const getCommentary = (ball) => {

        if (ball.commentary) {
            return ball.commentary;
        }

        if (ball.isWicket) {
            return "WICKET! Another wicket falls.";
        }

        if (ball.extraType === "wide") {
            return "Wide ball. Extra run added.";
        }

        if (ball.extraType === "no-ball") {
            return "No-ball. Extra run added.";
        }

        if (ball.runs === 6) {
            return "SIX! Six runs added to the score.";
        }

        if (ball.runs === 4) {
            return "FOUR! Four runs added to the score.";
        }

        if (ball.runs === 0) {
            return "Dot ball. No runs scored.";
        }

        return `${ball.runs} run(s) scored.`;
    };

    const getBallLabel = (ball) => {

        if (ball.isWicket) return "W";

        if (ball.extraType === "wide") return "Wd";

        if (ball.extraType === "no-ball") return "Nb";

        return ball.runs;
    };

    return (
        <section className="panel commentary-panel">

            <div className="panel-header">
                <h2>Live Commentary</h2>
                <span className="live-label">● LIVE</span>
            </div>

            {recentBalls.length === 0 ? (

                <p>Waiting for the first delivery...</p>

            ) : (

                <div className="commentary-list">

                    {recentBalls.map(ball => (

                        <div
                            className="commentary-item"
                            key={ball.seq}
                        >

                            <div className="delivery-number">
                                {ball.over}.{ball.ball}
                            </div>

                            <span className={
                                `commentary-ball ${
                                    ball.isWicket
                                        ? "ball-wicket"
                                        : !ball.isLegal
                                        ? "ball-extra"
                                        : ball.runs === 4 || ball.runs === 6
                                        ? "ball-boundary"
                                        : "commentary-normal"
                                }`
                            }>
                                {getBallLabel(ball)}
                            </span>

                            <div className="commentary-content">

                                <p>{getCommentary(ball)}</p>

                                <small>
                                    {ball.battingTeam}
                                    {" · "}
                                    {ball.totalRuns}/{ball.totalWickets}
                                    {" · "}
                                    Innings {ball.innings}
                                </small>

                            </div>

                        </div>

                    ))}

                </div>

            )}

        </section>
    );
}

export default Commentary;