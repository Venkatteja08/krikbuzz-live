import { useAuth } from "../context/AuthContext";

function Leaderboard({ leaderboard }) {

    const { user } = useAuth();

    const getRankLabel = (rank) => {

        if (rank === 1) return "🥇";

        if (rank === 2) return "🥈";

        if (rank === 3) return "🥉";

        return rank;
    };

    return (
        <section className="panel leaderboard-panel">

            <div className="panel-header">

                <h2>Leaderboard</h2>

                <span className="live-label">
                    ● LIVE
                </span>

            </div>

            {leaderboard.length === 0 ? (

                <p className="empty-message">
                    No settled predictions yet.
                    Make a prediction to earn points!
                </p>

            ) : (

                <div className="leaderboard-table-container">

                    <table className="leaderboard-table">

                        <thead>
                            <tr>
                                <th>Rank</th>
                                <th>Fan</th>
                                <th>Predictions</th>
                                <th>Points</th>
                            </tr>
                        </thead>

                        <tbody>

                            {leaderboard.map(player => (

                                <tr
                                    key={player.userId}
                                    className={
                                        user?.id === player.userId
                                            ? "current-user"
                                            : ""
                                    }
                                >

                                    <td>
                                        {getRankLabel(player.rank)}
                                    </td>

                                    <td>
                                        {player.name}

                                        {user?.id === player.userId && (
                                            <span className="you-label">
                                                {" "} (You)
                                            </span>
                                        )}
                                    </td>

                                    <td>
                                        {player.totalPredictions}
                                    </td>

                                    <td className="leaderboard-points">
                                        {player.totalPoints}
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            )}

        </section>
    );
}

export default Leaderboard;