
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiEye,
  FiEyeOff,
  FiLock,
  FiSave,
  FiCheckCircle,
  FiAlertCircle,
} from "react-icons/fi";

import { changeUserPassword } from "../../services/userService";
import "../../css/ChangePassword.css";

function ChangePassword() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords((previous) => ({
      ...previous,
      [field]: !previous[field],
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const { currentPassword, newPassword, confirmPassword } = formData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from your current password.");
      return;
    }

    if (new TextEncoder().encode(newPassword).length > 72) {
      setError("New password cannot exceed 72 bytes.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    try {
      setSaving(true);

      // Decode the user ID from the JWT.
      // The backend independently verifies the token.
      const payload = token.split(".")[1];
      const base64 = payload
        .replace(/-/g, "+")
        .replace(/_/g, "/");

      const decodedPayload = JSON.parse(atob(base64));
      const userId = decodedPayload.userId;

      if (!userId) {
        throw new Error("Unable to identify your account.");
      }

      const response = await changeUserPassword(userId, {
        currentPassword,
        newPassword,
        confirmPassword,
      });

      setSuccess(
        response.message || "Password changed successfully."
      );

      setFormData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to change password. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const renderPasswordField = (
    label,
    name,
    placeholder,
    visibilityKey,
    autoComplete
  ) => (
    <div className="sf-form-group">
      <label htmlFor={name}>{label}</label>

      <div className="sf-password-field">
        <input
          id={name}
          type={showPasswords[visibilityKey] ? "text" : "password"}
          name={name}
          value={formData[name]}
          onChange={handleChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={saving}
        />

        <button
          type="button"
          onClick={() => togglePasswordVisibility(visibilityKey)}
          aria-label={
            showPasswords[visibilityKey]
              ? "Hide password"
              : "Show password"
          }
        >
          {showPasswords[visibilityKey] ? <FiEyeOff /> : <FiEye />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="sf-form-page">
      <div className="sf-form-container">

        <div className="sf-form-header">
          <button
            type="button"
            className="sf-back-button"
            onClick={() => navigate(-1)}
          >
            <FiArrowLeft />
            Back
          </button>

          <div>
            <h1>Change Password</h1>
            <p>Update your account password securely.</p>
          </div>
        </div>

        <form className="sf-form-card" onSubmit={handleSubmit}>
          <div className="sf-form-section">
            <div className="sf-form-section-heading">
              <FiLock />
              <div>
                <h2>Password Details</h2>
                <p>Enter your current password and choose a new one.</p>
              </div>
            </div>

            {renderPasswordField(
              "Current Password",
              "currentPassword",
              "Enter your current password",
              "current",
              "current-password"
            )}

            {renderPasswordField(
              "New Password",
              "newPassword",
              "Enter your new password",
              "new",
              "new-password"
            )}

            {renderPasswordField(
              "Confirm New Password",
              "confirmPassword",
              "Re-enter your new password",
              "confirm",
              "new-password"
            )}

            <p className="sf-password-hint">
              Your new password must contain at least 8 characters.
            </p>

            {error && (
              <div className="sf-form-error" role="alert">
                <FiAlertCircle />
                {error}
              </div>
            )}

            {success && (
              <div className="sf-form-success" role="status">
                <FiCheckCircle />
                {success}
              </div>
            )}
          </div>

          <div className="sf-form-footer">
            <button
              type="button"
              className="sf-cancel-button"
              onClick={() => navigate(-1)}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="sf-submit-button"
              disabled={saving}
            >
              <FiSave />
              {saving ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ChangePassword;
