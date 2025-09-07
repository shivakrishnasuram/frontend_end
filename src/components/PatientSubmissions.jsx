import React, { useEffect, useState } from "react";
import axios from "axios";

const PatientSubmissions = () => {
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchSubmissions = async () => {
            try {
                const token = localStorage.getItem("token"); // 🔑 assuming you store JWT in localStorage
                const res = await axios.get("http://localhost:5000/api/patient/submissions", {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setSubmissions(res.data);
            } catch (err) {
                setError(err.response?.data?.msg || "Failed to fetch submissions");
            } finally {
                setLoading(false);
            }
        };

        fetchSubmissions();
    }, []);

    if (loading) return <p className="text-center">Loading...</p>;
    if (error) return <p className="text-center text-red-500">{error}</p>;

    return (
        <div className="max-w-3xl mx-auto p-4">
            <h1 className="text-2xl font-bold mb-6 text-center">Your Submissions</h1>

            {submissions.length === 0 ? (
                <p className="text-center">No submissions found.</p>
            ) : (
                <div className="space-y-4">
                    {submissions.map((submission) => (
                        <div
                            key={submission._id}
                            className="border rounded-lg p-4 shadow-md bg-white"
                        >
                            <p>
                                <span className="font-semibold">Patient Name:</span>{" "}
                                {submission.patientName}
                            </p>
                            <p>
                                <span className="font-semibold">Age:</span> {submission.age}
                            </p>
                            <p>
                                <span className="font-semibold">Problem:</span>{" "}
                                {submission.problemDescription}
                            </p>
                            <p>
                                <span className="font-semibold">Submitted On:</span>{" "}
                                {new Date(submission.createdAt).toLocaleString()}
                            </p>
                            {submission.originalImageLink && (
                                <div className="mt-2">
                                    <span className="font-semibold">Teeth Photo:</span>
                                    <img
                                        src={submission.originalImageLink}
                                        alt="Teeth"
                                        className="w-40 mt-2 rounded-md border"
                                    />
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default PatientSubmissions;
