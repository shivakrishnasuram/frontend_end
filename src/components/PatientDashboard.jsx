import React, { useState } from 'react';
import axios from 'axios';
import PatientSubmissions from './PatientSubmissions';

const PatientDashboard = ({ onLogout }) => {
    const [submissionFormData, setSubmissionFormData] = useState({
        patientName: '',
        age: '',
        problemDescription: '',
        teethPhoto: null,
    });
    const [message, setMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [imagePreview, setImagePreview] = useState(null);

    const handleSubmissionChange = (e) => {
        const { name, value, files } = e.target;
        if (name === 'teethPhoto' && files && files[0]) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                setSubmissionFormData((prev) => ({
                    ...prev,
                    [name]: file,
                }));
                setImagePreview(URL.createObjectURL(file));
            } else {
                setMessage('Please select a valid image file.');
                setSubmissionFormData((prev) => ({
                    ...prev,
                    [name]: null,
                }));
                setImagePreview(null);
            }
        } else {
            setSubmissionFormData((prev) => ({
                ...prev,
                [name]: value,
            }));
        }
    };

    const handleSubmissionSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        setIsSubmitting(true);

        const formData = new FormData();
        formData.append('patientName', submissionFormData.patientName);
        formData.append('age', submissionFormData.age);
        formData.append('problemDescription', submissionFormData.problemDescription);
        formData.append('teethPhoto', submissionFormData.teethPhoto);

        try {
            await axios.post('http://localhost:5000/api/patient/submit', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setMessage('Submission successful! Your submission has been sent for review.');
            setSubmissionFormData({
                patientName: '',
                age: '',
                problemDescription: '',
                teethPhoto: null,
            });
            setImagePreview(null); // Clear image preview
        } catch (err) {
            setMessage(err.response?.data?.msg || 'Failed to submit. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="card w-full max-w-lg mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Patient Dashboard</h1>
                <button
                    onClick={onLogout}
                    className="bg-red-500 text-white font-semibold px-4 py-2 rounded-lg hover:bg-red-600 transition duration-300"
                >
                    Logout
                </button>
            </div>
            {message && <p className={`text-center mb-4 ${message.includes('successful') ? 'text-green-500' : 'text-red-500'}`}>{message}</p>}
            <form onSubmit={handleSubmissionSubmit} className="space-y-4">
                <input
                    type="text"
                    name="patientName"
                    placeholder="Patient Name"
                    value={submissionFormData.patientName}
                    onChange={handleSubmissionChange}
                    required
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                    type="number"
                    name="age"
                    placeholder="Age"
                    value={submissionFormData.age}
                    onChange={handleSubmissionChange}
                    required
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <textarea
                    name="problemDescription"
                    placeholder="Problem Description"
                    value={submissionFormData.problemDescription}
                    onChange={handleSubmissionChange}
                    required
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                ></textarea>
                <div>
                    <input
                        type="file"
                        name="teethPhoto"
                        accept="image/*"
                        onChange={handleSubmissionChange}
                        required
                        className="w-full px-4 py-2 border rounded-lg file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {imagePreview && (
                        <div className="mt-4 flex flex-col items-center">
                            <h3 className="text-lg font-medium mb-2">Image Preview:</h3>
                            <img
                                src={imagePreview}
                                alt="Teeth Preview"
                                className="w-64 h-auto rounded-lg shadow-lg border-2 border-gray-300"
                            />
                        </div>
                    )}
                </div>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full text-white font-semibold py-2 rounded-lg transition duration-300 ${isSubmitting ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                >
                    {isSubmitting ? 'Submitting...' : 'Submit'}
                </button>
            </form>
            {/* The PatientSubmissions component is not part of this snippet but can be added here */}
            {/* <PatientSubmissions /> */}
        </div>
    );
};

export default PatientDashboard;