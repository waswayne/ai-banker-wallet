import React, { useState } from "react";
import '../Popup/Popup.css';
import { getToken, getUsername } from "../../utils/authStorage";

export default function UpdatePasswordPopup({ onClose, onSuccess }) {
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");

    const handleUpdatePassword = async () => {
        if (newPassword !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        try {
            const response = await fetch("http://localhost:8000/auth/updatePassword", {
                method: "PATCH",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${getToken()}`
                },
                body: JSON.stringify({ 
                    username: getUsername(),
                    newPassword 
                }),
            });

            const data = await response.json();
            if (response.ok && data.status === 200) {
                onSuccess(data.data.message);
                onClose();
            } else {
                setError(data.error?.message || "Password update failed");
            }
        } catch (err) {
            setError("Server error: " + err.message);
        }
    };

    return (
        <div className="popup-overlay">
            <div className="popup">
                <button className="close-button" onClick={onClose}>×</button>
                <h2>Update Password</h2>
                <input
                    id="update-password"
                    name="newPassword"
                    type="password"
                    placeholder="New Password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                />
                <input
                    id="update-password-confirm"
                    name="confirmPassword"
                    type="password"
                    placeholder="Confirm Password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                />
                {error && <p className="error">{error}</p>}
                <button className="btn" onClick={handleUpdatePassword}>
                    Update Password
                </button>
            </div>
        </div>
    );
}
