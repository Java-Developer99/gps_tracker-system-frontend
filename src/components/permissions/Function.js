
import React, { useEffect, useState } from "react";
import {
    getFunctions,
    addFunction,
} from "../../services/functionService";

import "../../css/Function.css";

const Function = () => {
    const [functions, setFunctions] = useState([]);
    const [funName, setFunName] = useState("");
    const [funUrl, setFunUrl] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchFunctions = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getFunctions();
            setFunctions(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(
                err.response?.data?.message || "Failed to fetch functions"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFunctions();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!funName.trim()) {
            setError("Function name is required");
            return;
        }

        try {
            setSaving(true);

            const response = await addFunction({
                funName: funName.trim(),
                funUrl: funUrl.trim(),
            });

            setSuccess(
                response.message || "Function added successfully"
            );

            setFunName("");
            setFunUrl("");

            await fetchFunctions();
        } catch (err) {
            setError(
                err.response?.data?.message || "Failed to add function"
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="function-page">
            <div className="function-page-header">
                <div>
                    <h2>Functions</h2>
                    <p>Manage system functions and their permissions.</p>
                </div>

                <div className="function-count">
                    Total Functions: {functions.length}
                </div>
            </div>

            <div className="function-content">
                <div className="function-form-card">
                    <h3>Add New Function</h3>

                    <form onSubmit={handleSubmit}>
                        <div className="function-form-group">
                            <label>Function Name</label>
                            <input
                                type="text"
                                placeholder="Enter function name"
                                value={funName}
                                onChange={(e) => setFunName(e.target.value)}
                                required
                            />
                        </div>

                        <div className="function-form-group">
                            <label>Function URL</label>
                            <input
                                type="text"
                                placeholder="Enter function URL"
                                value={funUrl}
                                onChange={(e) => setFunUrl(e.target.value)}
                            />
                        </div>

                        {error && (
                            <div className="function-message function-error">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="function-message function-success">
                                {success}
                            </div>
                        )}

                        <button type="submit" disabled={saving}>
                            {saving ? "Adding..." : "Add Function"}
                        </button>
                    </form>
                </div>

                <div className="function-list-card">
                    <h3>Existing Functions</h3>

                    {loading ? (
                        <p>Loading functions...</p>
                    ) : functions.length === 0 ? (
                        <p>No functions found.</p>
                    ) : (
                        <div className="function-table-wrapper">
                            <table className="function-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Function Name</th>
                                        <th>Function URL</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {functions.map((item, index) => (
                                        <tr key={item._id}>
                                            <td>{index + 1}</td>
                                            <td>{item.funName}</td>
                                            <td>{item.funUrl || "—"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Function;
