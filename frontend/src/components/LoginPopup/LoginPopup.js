import React, { useState } from "react";
import './LoginPopup.css';
import '../Popup/Popup.css';
import RegisterPopup from "../RegisterPopup/RegisterPopup";
import { storeSession } from "../../utils/authStorage";

export default function LoginPopup({ onClose, onSuccess }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [walletLoading, setWalletLoading] = useState(false);
    const [showRegister, setShowRegister] = useState(false);

    const handleLogin = async () => {
        try {
            const response = await fetch("http://localhost:8000/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();
            if (response.ok && data.data && data.data.message) {
                storeSession(data.data.message, { username });
                onSuccess(data.data.message, { username });
            } else {
                setError(data.error?.message || data.data?.message || "Login failed");
            }
        } catch (err) {
            setError("Server error: " + err.message);
        }
    };

    const handleWalletLogin = async () => {
        if (!window.ethereum) {
            setError("No wallet detected. Install MetaMask or another injected wallet.");
            return;
        }

        setWalletLoading(true);
        setError("");

        try {
            const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
            const walletAddress = accounts?.[0];

            if (!walletAddress) {
                throw new Error("Wallet did not return an address");
            }

            const challengeResponse = await fetch("http://localhost:8000/auth/wallet/challenge", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ walletAddress }),
            });

            const challengeData = await challengeResponse.json();
            const challenge = challengeData.data?.message;

            if (!challengeResponse.ok || !challenge?.message) {
                throw new Error(challengeData.error?.message || "Failed to create wallet challenge");
            }

            const signature = await window.ethereum.request({
                method: "personal_sign",
                params: [challenge.message, walletAddress],
            });

            const verifyResponse = await fetch("http://localhost:8000/auth/wallet/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ walletAddress, signature }),
            });

            const verifyData = await verifyResponse.json();
            const session = verifyData.data?.message;

            if (!verifyResponse.ok || !session?.token) {
                throw new Error(verifyData.error?.message || "Wallet sign-in failed");
            }

            storeSession(session.token, session.user);
            onSuccess(session.token, session.user);
        } catch (err) {
            setError(err.message || "Wallet sign-in failed");
        } finally {
            setWalletLoading(false);
        }
    };

    if (showRegister) {
        return (
            <RegisterPopup
                onClose={() => setShowRegister(false)}
                onRegisterSuccess={(msg) => {
                    setShowRegister(false);
                    onSuccess(msg);
                }}
            />
        );
    }

    return (
        <div className="popup-overlay">
            <div className="popup">
                <button className="close-button" onClick={onClose}>×</button>
                <h2>Login</h2>
                <input
                    id="login-username"
                    name="username"
                    type="text"
                    placeholder="Username"
                    autoComplete="username"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                />
                <input
                    id="login-password"
                    name="password"
                    type="password"
                    placeholder="Password"
                    autoComplete="current-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                />
                {error && <p className="error">{error}</p>}
                <button className="btn" onClick={handleLogin}>Login</button>
                <button className="btn wallet-btn" onClick={handleWalletLogin} disabled={walletLoading}>
                    {walletLoading ? "Connecting..." : "Sign In With Wallet"}
                </button>
                <button className="btn" onClick={() => setShowRegister(true)}>
                    Register
                </button>

            </div>
        </div>
    );
}
