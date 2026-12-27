import { useState, useEffect, useRef } from "react";

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

function Chat({ matchId, messages, connectionStatus }) {

    const { user } = useAuth();

    const [text, setText] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // NEW: Reference to chat container
    const chatRef = useRef(null);

    // NEW: Track whether user is near the bottom
    const shouldScrollRef = useRef(true);

    // NEW: Detect manual scrolling
    const handleScroll = () => {

        const container = chatRef.current;

        if (!container) return;

        const distanceFromBottom =
            container.scrollHeight -
            container.scrollTop -
            container.clientHeight;

        shouldScrollRef.current =
            distanceFromBottom <= 80;
    };

    // NEW: Scroll when messages change
    useEffect(() => {

        const container = chatRef.current;

        if (container && shouldScrollRef.current) {

            container.scrollTop =
                container.scrollHeight;
        }

    }, [messages]);

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (
            !text.trim() ||
            loading ||
            connectionStatus !== "connected"
        ) {
            return;
        }

        setLoading(true);
        setError("");

        // NEW: Scroll to latest when sending a message
        shouldScrollRef.current = true;

        try {

            await apiRequest(
                `/matches/${matchId}/chat`,
                {
                    method: "POST",

                    body: JSON.stringify({
                        text: text.trim()
                    })
                }
            );

            setText("");

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);
        }
    };

    return (
        <section className="panel chat-panel">

            <div className="panel-header">

                <h2>Fan Chat</h2>

                <span className={`connection ${connectionStatus}`}>
                    ● {connectionStatus}
                </span>

            </div>

            {/* UPDATED: ref and onScroll */}

            <div
                className="chat-messages"
                ref={chatRef}
                onScroll={handleScroll}
                role="log"
                aria-label="Fan chat messages"
                aria-live="polite"
            >

                {messages.length === 0 && (
                    <p className="empty-message">
                        No messages yet. Start the conversation!
                    </p>
                )}

                {messages.map(message => (

                    <div
                        key={message.id}
                        className={
                            `chat-message ${
                                user?.id === message.userId
                                    ? "own-message"
                                    : ""
                            }`
                        }
                    >

                        <div className="chat-message-header">

                            <strong>
                                {message.name}
                            </strong>

                            <small>
                                {new Date(
                                    message.createdAt
                                ).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit"
                                })}
                            </small>

                        </div>

                        <p>{message.text}</p>

                    </div>

                ))}

            </div>

            {!user ? (

                <p>
                    <Link to="/login">Login</Link>
                    {" "}to join the conversation.
                </p>

            ) : (

                <form
                    className="chat-form"
                    onSubmit={handleSubmit}
                >

                    <input
                        type="text"
                        placeholder="Write a message..."
                        aria-label="Chat message"
                        value={text}
                        onChange={e => setText(e.target.value)}
                        maxLength={500}
                        disabled={loading}
                    />

                    <button
                        type="submit"
                        disabled={
                            loading ||
                            !text.trim() ||
                            connectionStatus !== "connected"
                        }
                    >
                        {loading ? "Sending..." : "Send"}
                    </button>

                </form>

            )}

            {error && (
                <p className="error-message" role="alert">
                    {error}
                </p>
            )}

            <p className="chat-note">
                Messages are moderated using AI.
                Please keep the conversation respectful.
            </p>

        </section>
    );
}

export default Chat;