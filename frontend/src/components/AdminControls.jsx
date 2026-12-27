import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

function AdminControls({ matchId }) {

    const { user } = useAuth();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const handleSimulate = async () => {

        if (loading) return;

        setLoading(true);
        setError("");
        setSuccess("");

        try {

            const data = await apiRequest(
                `/matches/${matchId}/simulate`,
                {
                    method: "POST"
                }
            );

            setSuccess(
                `Delivery ${data.ball.seq} simulated successfully`
            );

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);
        }
    };

    if (!user || user.role !== "admin") {
        return null;
    }

    return (
        <section className="panel admin-panel">

            <div className="panel-header">

                <h2>Admin Controls</h2>

                <span className="admin-badge">
                    ADMIN
                </span>

            </div>

            <p className="admin-description">
                Manually simulate the next delivery.
                All connected fans will receive the update.
            </p>

            <button
                className="simulate-button"
                onClick={handleSimulate}
                disabled={loading}
            >
                {loading
                    ? "Simulating..."
                    : "Simulate Next Ball"}
            </button>

            {success && (
                <p className="admin-success" role="status">
                    {success}
                </p>
            )}

            {error && (
                <p className="error-message" role="alert">
                    {error}
                </p>
            )}

        </section>
    );
}

export default AdminControls;