import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {

    const { user, logout } = useAuth();

    return (
        <nav className="navbar">

            <Link to="/" className="logo">
                Krikbuzz<span>Live</span>
            </Link>

            <div className="nav-actions">

                {user ? (
                    <>
                        <span className="nav-username">
                            {user.name}
                        </span>

                        {user.role === "admin" && (
                            <span className="admin-label">
                                Admin
                            </span>
                        )}

                        <button onClick={logout}>
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login">Login</Link>

                        <Link to="/signup">Sign up</Link>
                    </>
                )}

            </div>

        </nav>
    );
}

export default Navbar;