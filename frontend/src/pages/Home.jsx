import { useState, useEffect } from "react";
import { apiRequest } from "../services/api";
import { useMatchSocket } from "../hooks/useMatchSocket";

import Scoreboard from "../components/Scoreboard";
import Commentary from "../components/Commentary";
import Prediction from "../components/Prediction";
import Leaderboard from "../components/Leaderboard";
import Chat from "../components/Chat";
import AskAI from "../components/AskAI";
import AdminControls from "../components/AdminControls";

function Home() {

    const [match, setMatch] = useState(null);
    const [balls, setBalls] = useState([]);
    const [initialSeq, setInitialSeq] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    const [messages, setMessages] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const mergeMessages = (previous, incoming) => {

        const messageMap = new Map();

        [...previous, ...incoming].forEach(message => {
            messageMap.set(message.id, message);
        });

        return Array.from(messageMap.values())
            .sort((a, b) =>
                new Date(a.createdAt) - new Date(b.createdAt)
            )
            .slice(-50);
    };

    useEffect(() => {

        const fetchMatchData = async () => {

            try {

                const matchData = await apiRequest("/matches");

                const demoMatch = matchData.matches.find(
                    m => m.matchId === "demo"
                );

                if (!demoMatch) {
                    throw new Error("Demo match not found");
                }

                // NEW: Fetch only the current match cycle

                const ballData = await apiRequest(
                    `/matches/demo/balls?since=0` +
                    `&cycle=${demoMatch.cycle}` +
                    `&until=${demoMatch.lastSeq}`
                );

                // NEW: Backend already filters the balls

                const initialBalls = ballData.balls;

                const leaderboardData = await apiRequest(
                    "/matches/demo/leaderboard"
                );

                setLeaderboard(leaderboardData.leaderboard);

                const chatData = await apiRequest(
                    "/matches/demo/chat"
                );

                setMessages(chatData.messages);

                setMatch(demoMatch);
                setBalls(initialBalls);
                setInitialSeq(demoMatch.lastSeq);

            } catch (error) {

                setError(error.message);

            } finally {

                setLoading(false);
            }
        };

        fetchMatchData();

    }, []);

    const handleMessage = (data) => {

        if (data.type === "ball") {

            // NEW: Remove previous cycle balls from memory

            setBalls(prev => {

                const currentCycleBalls = prev.filter(
                    ball => ball.cycle === data.cycle
                );

                return [...currentCycleBalls, data];
            });

            setMatch(prev => ({
                ...prev,

                runs: data.totalRuns,
                wickets: data.totalWickets,
                legalBalls: data.legalBalls,
                innings: data.innings,
                battingTeam: data.battingTeam,

                bowlingTeam: data.battingTeam === prev.teamA
                    ? prev.teamB
                    : prev.teamA,

                cycle: data.cycle,
                lastSeq: data.seq,

                target: data.target,
                firstInningsRuns: data.firstInningsRuns,
                status: data.status,
                result: data.result

            }));
        }

        if (data.type === "commentary") {

            setBalls(prev => prev.map(ball =>
                ball.seq === data.seq
                    ? {
                        ...ball,
                        commentary: data.commentary
                    }
                    : ball
            ));
        }

        if (data.type === "leaderboard") {

            setLeaderboard(data.leaderboard);
        }

        if (data.type === "chat") {

            setMessages(prev =>
                mergeMessages(prev, [data.message])
            );
        }
    };

    const connectionStatus = useMatchSocket(
        initialSeq !== null ? "demo" : null,
        initialSeq,
        handleMessage
    );

    useEffect(() => {

        if (connectionStatus !== "connected") {
            return;
        }

        let active = true;

        const refreshData = async () => {

            try {

                const leaderboardData = await apiRequest(
                    "/matches/demo/leaderboard"
                );

                if (active) {
                    setLeaderboard(
                        leaderboardData.leaderboard
                    );
                }

                const chatData = await apiRequest(
                    "/matches/demo/chat"
                );

                if (active) {

                    setMessages(prev =>
                        mergeMessages(prev, chatData.messages)
                    );
                }

            } catch (error) {

                console.error(
                    "Refresh error:",
                    error.message
                );
            }
        };

        refreshData();

        return () => {
            active = false;
        };

    }, [connectionStatus]);

    if (loading) {

        return (
            <div className="page-state" role="status">
                <div className="loading-spinner"></div>
                <p>Loading live match...</p>
            </div>
        );
    }

    if (error) {

        return (
            <div className="page-state" role="alert">

                <h2>Unable to load match</h2>

                <p>{error}</p>

                <button onClick={() => window.location.reload()}>
                    Try Again
                </button>

            </div>
        );
    }

    if (!match) {

        return (
            <div className="page-state">
                <p>No match available</p>
            </div>
        );
    }

    return (
        <main className="match-container">

            <div className="match-page-heading">

                <div>
                    <h1>Live Match Centre</h1>
                    <p>Live scores, predictions and AI insights</p>
                </div>

                <span className="demo-label">
                    SIMULATED MATCH
                </span>

            </div>

            <Scoreboard
                match={match}
                balls={balls}
                connectionStatus={connectionStatus}
            />

            <AdminControls matchId={match.matchId} />

            <div className="match-content-grid">

                <div className="main-column">

                    <Commentary
                        balls={balls}
                        match={match}
                    />

                    <AskAI matchId={match.matchId} />

                </div>

                <aside className="side-column">

                    <Prediction
                        match={match}
                        balls={balls}
                    />

                    <Leaderboard
                        leaderboard={leaderboard}
                    />

                    <Chat
                        matchId={match.matchId}
                        messages={messages}
                        connectionStatus={connectionStatus}
                    />

                </aside>

            </div>

            <footer className="match-footer">

                <strong>Krikbuzz Live</strong>

                <p>
                    Real-time simulated cricket match centre
                    with AI-powered features.
                </p>

            </footer>

        </main>
    );
}

export default Home;