import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const AdminDashboard = ({ onLogout }) => {
    const [submissions, setSubmissions] = useState([]);
    const [selectedSubmission, setSelectedSubmission] = useState(null);
    const [message, setMessage] = useState('');
    const canvasRef = useRef(null);
    const reportContentRef = useRef(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [ctx, setCtx] = useState(null);
    const [originalImage, setOriginalImage] = useState(null);

    // 🔹 Fetch submissions from backend
    const fetchAdminSubmissions = async () => {
        setMessage('');
        try {
            const res = await axios.get('http://localhost:5000/api/admin/submissions');
            setSubmissions(res.data);
            setMessage('Submissions fetched successfully.');
        } catch (err) {
            setMessage(err.response?.data?.msg || 'Failed to fetch submissions.');
        }
    };

    // 🔹 Fetch data when component mounts
    useEffect(() => {
        fetchAdminSubmissions();
    }, []);

    // 🔹 Prepare canvas when new submission is selected
    useEffect(() => {
        if (selectedSubmission && canvasRef.current) {
            const canvas = canvasRef.current;
            const context = canvas.getContext('2d');
            setCtx(context);
            
            // Set a fixed size for the annotation canvas
            canvas.width = 600;
            canvas.height = 400;
            
            // Clear canvas with white background
            context.fillStyle = 'white';
            context.fillRect(0, 0, canvas.width, canvas.height);
            
            // Set drawing styles
            context.strokeStyle = '#ef4444';
            context.lineWidth = 3;
            context.lineCap = 'round';
            
            // Load the original image separately for reference
            if (selectedSubmission.originalImageLink) {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = () => {
                    setOriginalImage(img);
                };
                img.src = selectedSubmission.originalImageLink;
            }
        }
    }, [selectedSubmission]);

    // 🔹 Drawing functionality
    const getMousePos = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const scaleX = canvasRef.current.width / rect.width;
        const scaleY = canvasRef.current.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    };

    const handleAnnotateStart = (e) => {
        setIsDrawing(true);
        const { x, y } = getMousePos(e);
        ctx.beginPath();
        ctx.moveTo(x, y);
    };

    const handleAnnotateMove = (e) => {
        if (!isDrawing || !ctx) return;
        const { x, y } = getMousePos(e);
        ctx.lineTo(x, y);
        ctx.stroke();
    };

    const handleAnnotateEnd = () => {
        setIsDrawing(false);
    };

    const handleClearAnnotation = () => {
        if (ctx && canvasRef.current) {
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            setMessage('Annotation cleared!');
        }
    };

    // 🔹 Generate PDF report
    const handleGenerateReport = () => {
        setMessage('');
        if (!selectedSubmission) {
            setMessage('Please select a submission first.');
            return;
        }

        // Get the annotated image from canvas
        const annotatedImageData = canvasRef.current.toDataURL('image/png');
        
        // Create a temporary div to structure the PDF content
        const pdfContent = document.createElement('div');
        pdfContent.style.padding = '20px';
        pdfContent.style.fontFamily = 'Arial, sans-serif';
        pdfContent.style.width = '794px'; // A4 width in pixels (at 96 DPI)
        pdfContent.style.backgroundColor = 'white';
        
        // Add patient details
        pdfContent.innerHTML = `
            <h1 style="text-align: center; color: #2d3748; margin-bottom: 20px;">Dental Analysis Report</h1>
            <div style="background-color: #f7fafc; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
                <h2 style="color: #2d3748; margin-bottom: 10px;">Patient Information</h2>
                <p><strong>Patient Name:</strong> ${selectedSubmission.patientName}</p>
                <p><strong>Age:</strong> ${selectedSubmission.age}</p>
                <p><strong>Description:</strong> ${selectedSubmission.problemDescription}</p>
                <p><strong>Report Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
            
            <div style="display: flex; justify-content: space-between; margin-bottom: 20px;">
                <div style="width: 48%; text-align: center;">
                    <h3 style="color: #2d3748; margin-bottom: 10px; border-bottom: 2px solid #e2e8f0; padding-bottom: 5px;">Annotations & Notes</h3>
                    <div style="width: 100%; height: 300px; border: 1px solid #cbd5e0; border-radius: 4px; background-color: white; display: flex; align-items: center; justify-content: center;">
                        <img src="${annotatedImageData}" style="max-width: 100%; max-height: 100%;" />
                    </div>
                </div>
                <div style="width: 48%; text-align: center;">
                    <h3 style="color: #2d3748; margin-bottom: 10px; border-bottom: 2px solid #e2e8f0; padding-bottom: 5px;">Teeth Image</h3>
                    <div style="width: 100%; height: 300px; border: 1px solid #cbd5e0; border-radius: 4px; background-color: #f7fafc; display: flex; align-items: center; justify-content: center;">
                        <img src="${selectedSubmission.originalImageLink}" style="max-width: 100%; max-height: 100%;" />
                    </div>
                </div>
            </div>
            
            <div style="margin-top: 30px; padding: 15px; background-color: #f7fafc; border-radius: 8px;">
                <h3 style="color: #2d3748; margin-bottom: 10px;">Professional Analysis</h3>
                <p style="color: #4a5568; font-style: italic;">Add your professional analysis and recommendations here...</p>
            </div>
            
            <div style="margin-top: 30px; text-align: center; color: #718096; font-size: 12px; border-top: 1px solid #e2e8f0; padding-top: 10px;">
                <p>Generated by Dental Analysis System • ${new Date().toLocaleDateString()}</p>
            </div>
        `;
        
        // Append to body temporarily
        document.body.appendChild(pdfContent);
        
        // Generate PDF from the content
        html2canvas(pdfContent, { 
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff'
        }).then(canvas => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const imgWidth = 210;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            
            pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
            pdf.save(`Dental_Report_${selectedSubmission.patientName}.pdf`);
            
            // Clean up
            document.body.removeChild(pdfContent);
            
            setMessage('PDF report generated and downloaded!');
        }).catch(err => {
            // Clean up even if there's an error
            document.body.removeChild(pdfContent);
            setMessage('Failed to generate PDF. Please try again.');
            console.error(err);
        });
    };

    return (
        <div className="card w-full max-w-4xl mx-auto rounded-xl shadow-lg bg-white p-6 my-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
                <button
                    onClick={onLogout}
                    className="bg-red-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-red-600 transition-colors duration-200 shadow-md"
                >
                    Logout
                </button>
            </div>
            <p className={`text-center mb-4 text-sm font-medium ${message.includes('success') || message.includes('downloaded') ? 'text-green-600' : 'text-red-500'}`}>{message}</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Submission List */}
                <div className="md:col-span-1 rounded-lg shadow-inner bg-gray-50 p-4">
                    <h2 className="text-xl font-semibold mb-2 text-gray-700">Submissions</h2>
                    <div className="space-y-2 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-2">
                        {submissions.length > 0 ? (
                            submissions.map(sub => (
                                <div
                                    key={sub._id}
                                    onClick={() => setSelectedSubmission(sub)}
                                    className={`p-4 rounded-lg cursor-pointer transition-colors duration-200 ease-in-out ${selectedSubmission && selectedSubmission._id === sub._id ? 'bg-blue-100 border-blue-400 border-2' : 'hover:bg-gray-100 border border-gray-200'}`}
                                >
                                    <p className="font-semibold text-gray-800">Patient: {sub.patientName}</p>
                                    <p className="text-sm text-gray-600">Age: {sub.age}</p>
                                    <p className="text-xs text-gray-500">Problem: {sub.problemDescription.substring(0, 35)}...</p>
                                </div>
                            ))
                        ) : (
                            <p className="text-gray-500 text-center">No submissions found</p>
                        )}
                    </div>
                </div>

                {/* Main Content Area */}
                {selectedSubmission && (
                    <div className="md:col-span-2 space-y-4">
                        <div ref={reportContentRef}>
                            <div className="p-6 border rounded-lg bg-gray-50 mb-4 shadow-sm">
                                <h2 className="text-2xl font-semibold mb-2 text-gray-800">Patient Details</h2>
                                <p className="text-gray-700"><strong className="text-gray-900">Patient Name:</strong> {selectedSubmission.patientName}</p>
                                <p className="text-gray-700"><strong className="text-gray-900">Age:</strong> {selectedSubmission.age}</p>
                                <p className="text-gray-700"><strong className="text-gray-900">Description:</strong> {selectedSubmission.problemDescription}</p>
                            </div>

                            <div className="flex flex-col md:flex-row gap-4 mb-4">
                                <div className="flex-1 flex flex-col items-center">
                                    <h3 className="text-lg font-semibold mb-2 text-gray-700">Annotation Space</h3>
                                    <div className="relative w-full border-2 border-gray-300 rounded-lg overflow-hidden bg-white">
                                        <canvas
                                            ref={canvasRef}
                                            onMouseDown={handleAnnotateStart}
                                            onMouseMove={handleAnnotateMove}
                                            onMouseUp={handleAnnotateEnd}
                                            onMouseLeave={handleAnnotateEnd}
                                            onTouchStart={(e) => {
                                                e.preventDefault();
                                                handleAnnotateStart(e.touches[0]);
                                            }}
                                            onTouchMove={(e) => {
                                                e.preventDefault();
                                                handleAnnotateMove(e.touches[0]);
                                            }}
                                            onTouchEnd={handleAnnotateEnd}
                                            className="w-full h-64 cursor-crosshair touch-none bg-white"
                                            style={{ backgroundColor: 'white' }}
                                        ></canvas>
                                    </div>
                                    <p className="text-sm text-gray-500 mt-2">Draw annotations in the white space above</p>
                                </div>
                                <div className="flex-1 flex flex-col items-center">
                                    <h3 className="text-lg font-semibold mb-2 text-gray-700">Teeth Image Reference</h3>
                                    {originalImage && (
                                        <img
                                            src={originalImage.src}
                                            alt="Original Patient Teeth"
                                            className="w-full h-64 object-contain rounded-lg border-2 border-gray-300 shadow-sm bg-gray-100"
                                        />
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 w-full mt-4">
                            <button
                                onClick={() => setMessage('Save functionality would require a backend and is not implemented in this frontend-only example.')}
                                className="flex-1 bg-green-600 text-white font-semibold py-3 rounded-lg hover:bg-green-700 transition-colors duration-200 shadow-md"
                            >
                                Save Annotation
                            </button>
                            <button
                                onClick={handleClearAnnotation}
                                className="flex-1 bg-gray-500 text-white font-semibold py-3 rounded-lg hover:bg-gray-600 transition-colors duration-200 shadow-md"
                            >
                                Clear Annotation
                            </button>
                            <button
                                onClick={handleGenerateReport}
                                className="flex-1 bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 transition-colors duration-200 shadow-md"
                            >
                                Generate PDF Report
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboard;


// import React, { useState, useEffect, useRef } from 'react';
// import axios from 'axios';
// import html2canvas from 'html2canvas';
// import jsPDF from 'jspdf';

// const AdminDashboard = () => {
//     const [submissions, setSubmissions] = useState([]);
//     const [selectedSubmission, setSelectedSubmission] = useState(null);
//     const [message, setMessage] = useState('');
//     const canvasRef = useRef(null);
//     const reportContentRef = useRef(null);
//     const [isDrawing, setIsDrawing] = useState(false);
//     const [ctx, setCtx] = useState(null);
//     const [originalImage, setOriginalImage] = useState(null);

//     // 🔹 Fetch submissions from backend
//     const fetchAdminSubmissions = async () => {
//         setMessage('');
//         try {
//             const res = await axios.get('http://localhost:5000/api/admin/submissions');
//             setSubmissions(res.data);
//             setMessage('Submissions fetched successfully.');
//         } catch (err) {
//             setMessage(err.response?.data?.msg || 'Failed to fetch submissions.');
//         }
//     };

//     // 🔹 Fetch data when component mounts
//     useEffect(() => {
//         fetchAdminSubmissions();
//     }, []);

//     // 🔹 Prepare canvas and image when new submission is selected
//     useEffect(() => {
//         if (selectedSubmission && selectedSubmission.originalImageLink && canvasRef.current) {
//             const canvas = canvasRef.current;
//             const context = canvas.getContext('2d');
//             setCtx(context);

//             const img = new Image();
//             img.crossOrigin = "anonymous";
//             img.onload = () => {
//                 setOriginalImage(img);
//                 canvas.width = img.width;
//                 canvas.height = img.height;
//                 context.drawImage(img, 0, 0, img.width, img.height);
//             };
//             img.src = selectedSubmission.originalImageLink;
//         }
//     }, [selectedSubmission]);

//     // 🔹 Drawing functionality
//     const getMousePos = (e) => {
//         const rect = canvasRef.current.getBoundingClientRect();
//         const scaleX = canvasRef.current.width / rect.width;
//         const scaleY = canvasRef.current.height / rect.height;
//         return {
//             x: (e.clientX - rect.left) * scaleX,
//             y: (e.clientY - rect.top) * scaleY
//         };
//     };

//     const handleAnnotateStart = (e) => {
//         setIsDrawing(true);
//         const { x, y } = getMousePos(e);
//         ctx.beginPath();
//         ctx.moveTo(x, y);
//     };

//     const handleAnnotateMove = (e) => {
//         if (!isDrawing || !ctx) return;
//         const { x, y } = getMousePos(e);
//         ctx.lineTo(x, y);
//         ctx.strokeStyle = '#ef4444';
//         ctx.lineWidth = 5;
//         ctx.stroke();
//     };

//     const handleAnnotateEnd = () => {
//         setIsDrawing(false);
//         if (ctx) ctx.closePath();
//     };

//     const handleClearAnnotation = () => {
//         if (ctx && originalImage && canvasRef.current) {
//             ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
//             ctx.drawImage(originalImage, 0, 0, canvasRef.current.width, canvasRef.current.height);
//             setMessage('Annotation cleared!');
//         }
//     };

//     // 🔹 Generate PDF report
//     const handleGenerateReport = () => {
//         setMessage('');
//         if (!selectedSubmission) {
//             setMessage('Please select a submission first.');
//             return;
//         }

//         // Get the annotated image from canvas
//         const annotatedImageData = canvasRef.current.toDataURL('image/png');

//         // Create a temporary div to structure the PDF content
//         const pdfContent = document.createElement('div');
//         pdfContent.style.padding = '20px';
//         pdfContent.style.fontFamily = 'Arial, sans-serif';

//         // Add patient details
//         pdfContent.innerHTML = `
//             <h1 style="text-align: center; color: #2d3748; margin-bottom: 20px;">Dental Report</h1>
//             <div style="background-color: #f7fafc; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
//                 <h2 style="color: #2d3748; margin-bottom: 10px;">Patient Details</h2>
//                 <p><strong>Patient Name:</strong> ${selectedSubmission.patientName}</p>
//                 <p><strong>Age:</strong> ${selectedSubmission.age}</p>
//                 <p><strong>Description:</strong> ${selectedSubmission.problemDescription}</p>
//             </div>
//             <div style="display: flex; justify-content: space-between; margin-bottom: 20px;">
//                 <div style="width: 48%;">
//                     <h3 style="color: #2d3748; margin-bottom: 10px;">Annotated Image</h3>
//                     <img src="${annotatedImageData}" style="width: 100%; border: 1px solid #cbd5e0; border-radius: 4px;" />
//                 </div>
//                 <div style="width: 48%;">
//                     <h3 style="color: #2d3748; margin-bottom: 10px;">Original Image</h3>
//                     <img src="${selectedSubmission.originalImageLink}" style="width: 100%; border: 1px solid #cbd5e0; border-radius: 4px;" />
//                 </div>
//             </div>
//             <div style="margin-top: 30px; text-align: center; color: #718096; font-size: 12px;">
//                 <p>Report generated on ${new Date().toLocaleDateString()}</p>
//             </div>
//         `;

//         // Append to body temporarily
//         document.body.appendChild(pdfContent);

//         // Generate PDF from the content
//         html2canvas(pdfContent, { scale: 2 }).then(canvas => {
//             const imgData = canvas.toDataURL('image/png');
//             const pdf = new jsPDF('p', 'mm', 'a4');
//             const imgWidth = 210;
//             const pageHeight = 297;
//             const imgHeight = (canvas.height * imgWidth) / canvas.width;
//             let heightLeft = imgHeight;
//             let position = 0;

//             pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
//             heightLeft -= pageHeight;

//             while (heightLeft >= 0) {
//                 position = heightLeft - imgHeight;
//                 pdf.addPage();
//                 pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
//                 heightLeft -= pageHeight;
//             }

//             pdf.save(`Dental_Report_${selectedSubmission.patientName}.pdf`);

//             // Clean up
//             document.body.removeChild(pdfContent);

//             setMessage('PDF report generated and downloaded!');
//         }).catch(err => {
//             // Clean up even if there's an error
//             document.body.removeChild(pdfContent);
//             setMessage('Failed to generate PDF. Please try again.');
//             console.error(err);
//         });
//     };

//     return (
//         <div className="card w-full max-w-4xl mx-auto rounded-xl shadow-lg bg-white p-6 my-8">
//             <div className="flex justify-between items-center mb-6">
//                 <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
//             </div>
//             <p className={`text-center mb-4 text-sm font-medium ${message.includes('success') || message.includes('downloaded') ? 'text-green-600' : 'text-red-500'}`}>{message}</p>

//             <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
//                 {/* Submission List */}
//                 <div className="md:col-span-1 rounded-lg shadow-inner bg-gray-50 p-4">
//                     <h2 className="text-xl font-semibold mb-2 text-gray-700">Submissions</h2>
//                     <div className="space-y-2 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-2">
//                         {submissions.length > 0 ? (
//                             submissions.map(sub => (
//                                 <div
//                                     key={sub._id}
//                                     onClick={() => setSelectedSubmission(sub)}
//                                     className={`p-4 rounded-lg cursor-pointer transition-colors duration-200 ease-in-out ${selectedSubmission && selectedSubmission._id === sub._id ? 'bg-blue-100 border-blue-400 border-2' : 'hover:bg-gray-100 border border-gray-200'}`}
//                                 >
//                                     <p className="font-semibold text-gray-800">Patient: {sub.patientName}</p>
//                                     <p className="text-sm text-gray-600">Age: {sub.age}</p>
//                                     <p className="text-xs text-gray-500">Problem: {sub.problemDescription.substring(0, 35)}...</p>
//                                 </div>
//                             ))
//                         ) : (
//                             <p className="text-gray-500 text-center">No submissions found</p>
//                         )}
//                     </div>
//                 </div>

//                 {/* Main Content Area */}
//                 {selectedSubmission && (
//                     <div className="md:col-span-2 space-y-4">
//                         <div ref={reportContentRef}>
//                             <div className="p-6 border rounded-lg bg-gray-50 mb-4 shadow-sm">
//                                 <h2 className="text-2xl font-semibold mb-2 text-gray-800">Patient Details</h2>
//                                 <p className="text-gray-700"><strong className="text-gray-900">Patient Name:</strong> {selectedSubmission.patientName}</p>
//                                 <p className="text-gray-700"><strong className="text-gray-900">Age:</strong> {selectedSubmission.age}</p>
//                                 <p className="text-gray-700"><strong className="text-gray-900">Description:</strong> {selectedSubmission.problemDescription}</p>
//                             </div>

//                             <div className="flex flex-col md:flex-row gap-4 mb-4">
//                                 <div className="flex-1 flex flex-col items-center">
//                                     <h3 className="text-lg font-semibold mb-2 text-gray-700">Annotate Here</h3>
//                                     <div className="relative w-full border-2 border-gray-300 rounded-lg overflow-hidden bg-black">
//                                         <canvas
//                                             ref={canvasRef}
//                                             onMouseDown={handleAnnotateStart}
//                                             onMouseMove={handleAnnotateMove}
//                                             onMouseUp={handleAnnotateEnd}
//                                             onMouseLeave={handleAnnotateEnd}
//                                             onTouchStart={(e) => {
//                                                 e.preventDefault();
//                                                 handleAnnotateStart(e.touches[0]);
//                                             }}
//                                             onTouchMove={(e) => {
//                                                 e.preventDefault();
//                                                 handleAnnotateMove(e.touches[0]);
//                                             }}
//                                             onTouchEnd={handleAnnotateEnd}
//                                             className="w-full h-auto cursor-crosshair touch-none"
//                                         ></canvas>
//                                     </div>
//                                 </div>
//                                 <div className="flex-1 flex flex-col items-center">
//                                     <h3 className="text-lg font-semibold mb-2 text-gray-700">Original Image (Reference)</h3>
//                                     {originalImage && (
//                                         <img
//                                             src={originalImage.src}
//                                             alt="Original Patient Teeth"
//                                             className="w-full h-auto rounded-lg border-2 border-gray-300 shadow-sm"
//                                         />
//                                     )}
//                                 </div>
//                             </div>
//                         </div>

//                         <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 w-full mt-4">
//                             <button
//                                 onClick={() => setMessage('Save functionality would require a backend and is not implemented in this frontend-only example.')}
//                                 className="flex-1 bg-green-600 text-white font-semibold py-3 rounded-lg hover:bg-green-700 transition-colors duration-200 shadow-md"
//                             >
//                                 Save Annotation
//                             </button>
//                             <button
//                                 onClick={handleClearAnnotation}
//                                 className="flex-1 bg-gray-500 text-white font-semibold py-3 rounded-lg hover:bg-gray-600 transition-colors duration-200 shadow-md"
//                             >
//                                 Clear Annotation
//                             </button>
//                             <button
//                                 onClick={handleGenerateReport}
//                                 className="flex-1 bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 transition-colors duration-200 shadow-md"
//                             >
//                                 Generate PDF Report
//                             </button>
//                         </div>
//                     </div>
//                 )}
//             </div>
//         </div>
//     );
// };

// export default AdminDashboard;
// import React, { useState, useEffect, useRef } from 'react';
// import axios from 'axios';

// const AdminDashboard = () => {
//     const [submissions, setSubmissions] = useState([]);
//     const [selectedSubmission, setSelectedSubmission] = useState(null);
//     const [message, setMessage] = useState('');
//     const canvasRef = useRef(null);
//     const reportContentRef = useRef(null);
//     const [isDrawing, setIsDrawing] = useState(false);
//     const [ctx, setCtx] = useState(null);
//     const [originalImage, setOriginalImage] = useState(null);

//     // 🔹 Fetch submissions from backend
//     const fetchAdminSubmissions = async () => {
//         setMessage('');
//         try {
//             const res = await axios.get('http://localhost:5000/api/admin/submissions');
//             setSubmissions(res.data);
//             setMessage('Submissions fetched successfully.');
//         } catch (err) {
//             setMessage(err.response?.data?.msg || 'Failed to fetch submissions.');
//         }
//     };

//     // 🔹 Fetch data when component mounts
//     useEffect(() => {
//         fetchAdminSubmissions();
//     }, []);

//     // 🔹 Prepare canvas and image when new submission is selected
//     useEffect(() => {
//         if (selectedSubmission && selectedSubmission.originalImageLink && canvasRef.current) {
//             const canvas = canvasRef.current;
//             const context = canvas.getContext('2d');
//             setCtx(context);

//             const img = new Image();
//             img.crossOrigin = "anonymous";
//             img.onload = () => {
//                 setOriginalImage(img);
//                 canvas.width = img.width;
//                 canvas.height = img.height;
//                 context.fillStyle = 'black';
//                 context.fillRect(0, 0, canvas.width, canvas.height);
//             };
//             img.src = selectedSubmission.originalImageLink;
//         }
//     }, [selectedSubmission]);

//     // 🔹 Drawing functionality
//     const getMousePos = (e) => {
//         const rect = canvasRef.current.getBoundingClientRect();
//         const scaleX = canvasRef.current.width / rect.width;
//         const scaleY = canvasRef.current.height / rect.height;
//         return {
//             x: (e.clientX - rect.left) * scaleX,
//             y: (e.clientY - rect.top) * scaleY
//         };
//     };

//     const handleAnnotateStart = (e) => {
//         setIsDrawing(true);
//         const { x, y } = getMousePos(e);
//         ctx.beginPath();
//         ctx.moveTo(x, y);
//     };

//     const handleAnnotateMove = (e) => {
//         if (!isDrawing || !ctx) return;
//         const { x, y } = getMousePos(e);
//         ctx.lineTo(x, y);
//         ctx.strokeStyle = '#ef4444';
//         ctx.lineWidth = 5;
//         ctx.stroke();
//     };

//     const handleAnnotateEnd = () => {
//         setIsDrawing(false);
//         if (ctx) ctx.closePath();
//     };

//     const handleClearAnnotation = () => {
//         if (ctx && canvasRef.current) {
//             ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
//             ctx.fillStyle = 'black';
//             ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
//             setMessage('Annotation cleared!');
//         }
//     };

//     // 🔹 Generate PDF report
//     const handleGenerateReport = () => {
//         setMessage('');
//         if (!selectedSubmission) {
//             setMessage('Please select a submission first.');
//             return;
//         }

//         const input = reportContentRef.current;
//         html2canvas(input, { scale: 2 }).then(canvas => {
//             const imgData = canvas.toDataURL('image/png');
//             const pdf = new jsPDF('p', 'mm', 'a4');
//             const imgWidth = 210;
//             const pageHeight = 297;
//             const imgHeight = (canvas.height * imgWidth) / canvas.width;
//             let heightLeft = imgHeight;
//             let position = 0;

//             pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
//             heightLeft -= pageHeight;

//             while (heightLeft >= 0) {
//                 position = heightLeft - imgHeight;
//                 pdf.addPage();
//                 pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
//                 heightLeft -= pageHeight;
//             }

//             pdf.save(`Report_${selectedSubmission.patientName}.pdf`);
//             setMessage('PDF report generated and downloaded!');
//         }).catch(err => {
//             setMessage('Failed to generate PDF. Please try again.');
//             console.error(err);
//         });
//     };

//     return (
//         <div className="card w-full max-w-4xl mx-auto rounded-xl shadow-lg bg-white p-6 my-8">
//             <div className="flex justify-between items-center mb-6">
//                 <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
//             </div>
//             <p className={`text-center mb-4 text-sm font-medium ${message.includes('success') || message.includes('downloaded') ? 'text-green-600' : 'text-red-500'}`}>{message}</p>

//             <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
//                 {/* Submission List */}
//                 <div className="md:col-span-1 rounded-lg shadow-inner bg-gray-50 p-4">
//                     <h2 className="text-xl font-semibold mb-2 text-gray-700">Submissions</h2>
//                     <div className="space-y-2 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-2">
//                         {submissions.length > 0 ? (
//                             submissions.map(sub => (
//                                 <div
//                                     key={sub._id}
//                                     onClick={() => setSelectedSubmission(sub)}
//                                     className={`p-4 rounded-lg cursor-pointer transition-colors duration-200 ease-in-out ${selectedSubmission && selectedSubmission._id === sub._id ? 'bg-blue-100 border-blue-400 border-2' : 'hover:bg-gray-100 border border-gray-200'}`}
//                                 >
//                                     <p className="font-semibold text-gray-800">Patient: {sub.patientName}</p>
//                                     <p className="text-sm text-gray-600">Age: {sub.age}</p>
//                                     <p className="text-xs text-gray-500">Problem: {sub.problemDescription.substring(0, 35)}...</p>
//                                 </div>
//                             ))
//                         ) : (
//                             <p className="text-gray-500 text-center">No submissions found</p>
//                         )}
//                     </div>
//                 </div>

//                 {/* Main Content Area */}
//                 {selectedSubmission && (
//                     <div className="md:col-span-2 space-y-4">
//                         <div ref={reportContentRef}>
//                             <div className="p-6 border rounded-lg bg-gray-50 mb-4 shadow-sm">
//                                 <h2 className="text-2xl font-semibold mb-2 text-gray-800">Patient Details</h2>
//                                 <p className="text-gray-700"><strong className="text-gray-900">Patient Name:</strong> {selectedSubmission.patientName}</p>
//                                 <p className="text-gray-700"><strong className="text-gray-900">Age:</strong> {selectedSubmission.age}</p>
//                                 <p className="text-gray-700"><strong className="text-gray-900">Description:</strong> {selectedSubmission.problemDescription}</p>
//                             </div>

//                             <div className="flex flex-col md:flex-row gap-4 mb-4">
//                                 <div className="flex-1 flex flex-col items-center">
//                                     <h3 className="text-lg font-semibold mb-2 text-gray-700">Annotate Here</h3>
//                                     <div className="relative w-full border-2 border-gray-300 rounded-lg overflow-hidden bg-black">
//                                         <canvas
//                                             ref={canvasRef}
//                                             onMouseDown={handleAnnotateStart}
//                                             onMouseMove={handleAnnotateMove}
//                                             onMouseUp={handleAnnotateEnd}
//                                             onMouseLeave={handleAnnotateEnd}
//                                             onTouchStart={handleAnnotateStart}
//                                             onTouchMove={handleAnnotateMove}
//                                             onTouchEnd={handleAnnotateEnd}
//                                             className="w-full h-auto cursor-crosshair touch-none"
//                                         ></canvas>
//                                     </div>
//                                 </div>
//                                 <div className="flex-1 flex flex-col items-center">
//                                     <h3 className="text-lg font-semibold mb-2 text-gray-700">Original Image (Reference)</h3>
//                                     {originalImage && (
//                                         <img
//                                             src={originalImage.src}
//                                             alt="Original Patient Teeth"
//                                             className="w-full h-auto rounded-lg border-2 border-gray-300 shadow-sm"
//                                         />
//                                     )}
//                                 </div>
//                             </div>
//                         </div>

//                         <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 w-full mt-4">
//                             <button
//                                 onClick={() => setMessage('Save functionality would require a backend and is not implemented in this frontend-only example.')}
//                                 className="flex-1 bg-green-600 text-white font-semibold py-3 rounded-lg hover:bg-green-700 transition-colors duration-200 shadow-md"
//                             >
//                                 Save Annotation
//                             </button>
//                             <button
//                                 onClick={handleClearAnnotation}
//                                 className="flex-1 bg-gray-500 text-white font-semibold py-3 rounded-lg hover:bg-gray-600 transition-colors duration-200 shadow-md"
//                             >
//                                 Clear Annotation
//                             </button>
//                             <button
//                                 onClick={handleGenerateReport}
//                                 className="flex-1 bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 transition-colors duration-200 shadow-md"
//                             >
//                                 Generate PDF Report
//                             </button>
//                         </div>
//                     </div>
//                 )}
//             </div>
//         </div>
//     );
// };

// export default AdminDashboard;
// import React, { useState, useEffect, useRef } from 'react';

// const AdminDashboard = () => {
//     const [submissions, setSubmissions] = useState([]);
//     const [selectedSubmission, setSelectedSubmission] = useState(null);
//     const [message, setMessage] = useState('');
//     const canvasRef = useRef(null);
//     const reportContentRef = useRef(null);
//     const [isDrawing, setIsDrawing] = useState(false);
//     const [ctx, setCtx] = useState(null);
//     const [originalImage, setOriginalImage] = useState(null);

//     // Mock data for demonstration
//     useEffect(() => {
//         const mockSubmissions = [
//             {
//                 _id: '1',
//                 patientName: 'John Doe',
//                 age: 25,
//                 problemDescription: 'Tooth pain in the upper left molar, sensitivity to cold drinks',
//                 originalImageLink: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBmMGYwIi8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzMzMzMzMyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkRlbnRhbCBYLVJheTwvdGV4dD4KPC9zdmc+'
//             },
//             {
//                 _id: '2',
//                 patientName: 'Jane Smith',
//                 age: 32,
//                 problemDescription: 'Bleeding gums and loose tooth in lower jaw',
//                 originalImageLink: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZTBlMGUwIi8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzMzMzMzMyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPk9yYWwgRXhhbTwvdGV4dD4KPC9zdmc+'
//             }
//         ];
//         setSubmissions(mockSubmissions);
//         setMessage('Mock submissions loaded successfully.');
//     }, []);

//     // Prepare canvas and image when new submission is selected
//     useEffect(() => {
//         if (selectedSubmission && selectedSubmission.originalImageLink && canvasRef.current) {
//             const canvas = canvasRef.current;
//             const context = canvas.getContext('2d');
//             setCtx(context);

//             const img = new Image();
//             img.crossOrigin = "anonymous";
//             img.onload = () => {
//                 setOriginalImage(img);
//                 canvas.width = img.width;
//                 canvas.height = img.height;
//                 context.fillStyle = 'black';
//                 context.fillRect(0, 0, canvas.width, canvas.height);

//                 // Draw the original image on canvas for annotation
//                 context.drawImage(img, 0, 0);
//             };
//             img.src = selectedSubmission.originalImageLink;
//         }
//     }, [selectedSubmission]);

//     // Drawing functionality
//     const getMousePos = (e) => {
//         const rect = canvasRef.current.getBoundingClientRect();
//         const scaleX = canvasRef.current.width / rect.width;
//         const scaleY = canvasRef.current.height / rect.height;
//         return {
//             x: (e.clientX - rect.left) * scaleX,
//             y: (e.clientY - rect.top) * scaleY
//         };
//     };

//     const handleAnnotateStart = (e) => {
//         e.preventDefault();
//         setIsDrawing(true);
//         const { x, y } = getMousePos(e);
//         ctx.beginPath();
//         ctx.moveTo(x, y);
//     };

//     const handleAnnotateMove = (e) => {
//         if (!isDrawing || !ctx) return;
//         e.preventDefault();
//         const { x, y } = getMousePos(e);
//         ctx.lineTo(x, y);
//         ctx.strokeStyle = '#ef4444';
//         ctx.lineWidth = 3;
//         ctx.stroke();
//     };

//     const handleAnnotateEnd = (e) => {
//         e.preventDefault();
//         setIsDrawing(false);
//         if (ctx) ctx.closePath();
//     };

//     const handleClearAnnotation = () => {
//         if (ctx && canvasRef.current && originalImage) {
//             ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
//             ctx.fillStyle = 'black';
//             ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
//             ctx.drawImage(originalImage, 0, 0);
//             setMessage('Annotation cleared!');
//         }
//     };

//     // Generate PDF report using browser's built-in functionality
//     const handleGenerateReport = async () => {
//         setMessage('');
//         if (!selectedSubmission) {
//             setMessage('Please select a submission first.');
//             return;
//         }

//         try {
//             setMessage('Generating PDF...');

//             // Create a new window for the report
//             const reportWindow = window.open('', '_blank');

//             // Get the annotated canvas as base64 image
//             const annotatedImageData = canvasRef.current ? canvasRef.current.toDataURL('image/png') : '';

//             // HTML content for the PDF
//             const reportHTML = `
//                 <!DOCTYPE html>
//                 <html>
//                 <head>
//                     <title>Medical Report - ${selectedSubmission.patientName}</title>
//                     <style>
//                         body {
//                             font-family: Arial, sans-serif;
//                             margin: 40px;
//                             line-height: 1.6;
//                             color: #333;
//                         }
//                         .header {
//                             text-align: center;
//                             border-bottom: 2px solid #333;
//                             padding-bottom: 20px;
//                             margin-bottom: 30px;
//                         }
//                         .patient-details {
//                             background: #f9f9f9;
//                             padding: 20px;
//                             border-radius: 5px;
//                             margin-bottom: 30px;
//                         }
//                         .patient-details h2 {
//                             color: #2563eb;
//                             margin-top: 0;
//                         }
//                         .detail-row {
//                             margin-bottom: 10px;
//                         }
//                         .detail-label {
//                             font-weight: bold;
//                             display: inline-block;
//                             width: 150px;
//                         }
//                         .images-section {
//                             margin-top: 30px;
//                         }
//                         .image-container {
//                             margin: 20px 0;
//                             text-align: center;
//                         }
//                         .image-container img {
//                             max-width: 100%;
//                             height: auto;
//                             border: 1px solid #ddd;
//                             border-radius: 5px;
//                         }
//                         .image-title {
//                             font-weight: bold;
//                             margin-bottom: 10px;
//                         }
//                         @media print {
//                             body { margin: 20px; }
//                             .no-print { display: none; }
//                         }
//                     </style>
//                 </head>
//                 <body>
//                     <div class="header">
//                         <h1>Medical Dental Report</h1>
//                         <p>Generated on: ${new Date().toLocaleDateString()}</p>
//                     </div>

//                     <div class="patient-details">
//                         <h2>Patient Information</h2>
//                         <div class="detail-row">
//                             <span class="detail-label">Patient Name:</span>
//                             <span>${selectedSubmission.patientName}</span>
//                         </div>
//                         <div class="detail-row">
//                             <span class="detail-label">Age:</span>
//                             <span>${selectedSubmission.age} years</span>
//                         </div>
//                         <div class="detail-row">
//                             <span class="detail-label">Problem Description:</span>
//                             <span>${selectedSubmission.problemDescription}</span>
//                         </div>
//                         <div class="detail-row">
//                             <span class="detail-label">Report Date:</span>
//                             <span>${new Date().toLocaleDateString()}</span>
//                         </div>
//                     </div>

//                     <div class="images-section">
//                         <h2>Medical Images</h2>

//                         <div class="image-container">
//                             <div class="image-title">Original Image</div>
//                             <img src="${selectedSubmission.originalImageLink}" alt="Original Medical Image" />
//                         </div>

//                         ${annotatedImageData ? `
//                         <div class="image-container">
//                             <div class="image-title">Annotated Image</div>
//                             <img src="${annotatedImageData}" alt="Annotated Medical Image" />
//                         </div>
//                         ` : ''}
//                     </div>

//                     <div class="no-print" style="margin-top: 40px; text-align: center;">
//                         <button onclick="window.print()" style="background: #2563eb; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; font-size: 16px;">
//                             Print/Save as PDF
//                         </button>
//                         <button onclick="window.close()" style="background: #6b7280; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; font-size: 16px; margin-left: 10px;">
//                             Close
//                         </button>
//                     </div>
//                 </body>
//                 </html>
//             `;

//             reportWindow.document.write(reportHTML);
//             reportWindow.document.close();

//             // Automatically trigger print dialog after a short delay
//             setTimeout(() => {
//                 reportWindow.focus();
//                 reportWindow.print();
//             }, 1000);

//             setMessage('PDF report generated! Print dialog opened in new window.');

//         } catch (err) {
//             setMessage('Failed to generate PDF. Please try again.');
//             console.error('PDF generation error:', err);
//         }
//     };

//     return (
//         <div className="card w-full max-w-6xl mx-auto rounded-xl shadow-lg bg-white p-6 my-8">
//             <div className="flex justify-between items-center mb-6">
//                 <h1 className="text-3xl font-bold text-gray-800">Admin Dashboard</h1>
//             </div>

//             <p className={`text-center mb-4 text-sm font-medium ${message.includes('success') || message.includes('generated') || message.includes('cleared')
//                     ? 'text-green-600' : 'text-red-500'
//                 }`}>
//                 {message}
//             </p>

//             <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
//                 {/* Submission List */}
//                 <div className="lg:col-span-1 rounded-lg shadow-inner bg-gray-50 p-4">
//                     <h2 className="text-xl font-semibold mb-4 text-gray-700">Patient Submissions</h2>
//                     <div className="space-y-3 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-3">
//                         {submissions.length > 0 ? (
//                             submissions.map(sub => (
//                                 <div
//                                     key={sub._id}
//                                     onClick={() => setSelectedSubmission(sub)}
//                                     className={`p-4 rounded-lg cursor-pointer transition-all duration-200 ease-in-out ${selectedSubmission && selectedSubmission._id === sub._id
//                                             ? 'bg-blue-100 border-blue-400 border-2 shadow-md'
//                                             : 'hover:bg-gray-100 border border-gray-200 hover:shadow-sm'
//                                         }`}
//                                 >
//                                     <p className="font-semibold text-gray-800">{sub.patientName}</p>
//                                     <p className="text-sm text-gray-600">Age: {sub.age}</p>
//                                     <p className="text-xs text-gray-500 mt-1">
//                                         {sub.problemDescription.substring(0, 45)}...
//                                     </p>
//                                 </div>
//                             ))
//                         ) : (
//                             <p className="text-gray-500 text-center py-4">No submissions found</p>
//                         )}
//                     </div>
//                 </div>

//                 {/* Main Content Area */}
//                 {selectedSubmission && (
//                     <div className="lg:col-span-2 space-y-6">
//                         <div ref={reportContentRef}>
//                             {/* Patient Details */}
//                             <div className="p-6 border rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 mb-6 shadow-sm">
//                                 <h2 className="text-2xl font-semibold mb-4 text-gray-800">Patient Details</h2>
//                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                                     <div>
//                                         <p className="text-gray-700 mb-2">
//                                             <strong className="text-gray-900">Patient Name:</strong> {selectedSubmission.patientName}
//                                         </p>
//                                         <p className="text-gray-700 mb-2">
//                                             <strong className="text-gray-900">Age:</strong> {selectedSubmission.age} years
//                                         </p>
//                                     </div>
//                                     <div>
//                                         <p className="text-gray-700">
//                                             <strong className="text-gray-900">Problem Description:</strong>
//                                         </p>
//                                         <p className="text-gray-600 mt-1">{selectedSubmission.problemDescription}</p>
//                                     </div>
//                                 </div>
//                             </div>

//                             {/* Images Section */}
//                             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
//                                 {/* Annotation Canvas */}
//                                 <div className="flex flex-col">
//                                     <h3 className="text-lg font-semibold mb-3 text-gray-700">Annotate Image</h3>
//                                     <div className="relative border-2 border-gray-300 rounded-lg overflow-hidden bg-black">
//                                         <canvas
//                                             ref={canvasRef}
//                                             onMouseDown={handleAnnotateStart}
//                                             onMouseMove={handleAnnotateMove}
//                                             onMouseUp={handleAnnotateEnd}
//                                             onMouseLeave={handleAnnotateEnd}
//                                             className="w-full h-auto cursor-crosshair max-h-80 object-contain"
//                                         />
//                                     </div>
//                                     <p className="text-sm text-gray-500 mt-2">Click and drag to draw annotations</p>
//                                 </div>

//                                 {/* Original Image */}
//                                 <div className="flex flex-col">
//                                     <h3 className="text-lg font-semibold mb-3 text-gray-700">Original Image</h3>
//                                     {originalImage && (
//                                         <img
//                                             src={originalImage.src}
//                                             alt="Original Patient Image"
//                                             className="w-full h-auto rounded-lg border-2 border-gray-300 shadow-sm max-h-80 object-contain"
//                                         />
//                                     )}
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Action Buttons */}
//                         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//                             <button
//                                 onClick={() => setMessage('Save functionality requires backend integration.')}
//                                 className="bg-green-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-green-700 transition-colors duration-200 shadow-md hover:shadow-lg"
//                             >
//                                 💾 Save Annotation
//                             </button>
//                             <button
//                                 onClick={handleClearAnnotation}
//                                 className="bg-gray-500 text-white font-semibold py-3 px-4 rounded-lg hover:bg-gray-600 transition-colors duration-200 shadow-md hover:shadow-lg"
//                             >
//                                 🗑️ Clear Annotation
//                             </button>
//                             <button
//                                 onClick={handleGenerateReport}
//                                 className="bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors duration-200 shadow-md hover:shadow-lg"
//                             >
//                                 📄 Generate PDF
//                             </button>
//                         </div>
//                     </div>
//                 )}

//                 {!selectedSubmission && (
//                     <div className="lg:col-span-2 flex items-center justify-center h-96 bg-gray-50 rounded-lg">
//                         <div className="text-center">
//                             <div className="text-6xl mb-4">📋</div>
//                             <p className="text-xl text-gray-600">Select a patient submission to begin</p>
//                         </div>
//                     </div>
//                 )}
//             </div>
//         </div>
//     );
// };

// export default AdminDashboard;



// import React, { useState, useEffect, useRef } from 'react';

// const AdminDashboard = () => {
//     // State to hold the list of mock patient submissions
//     const [submissions, setSubmissions] = useState([]);
//     // State to hold the currently selected submission
//     const [selectedSubmission, setSelectedSubmission] = useState(null);
//     // State for user messages and feedback
//     const [message, setMessage] = useState('');
//     // Refs to access the canvas and report content DOM elements
//     const canvasRef = useRef(null);
//     const reportContentRef = useRef(null);

//     // State for drawing functionality
//     const [isDrawing, setIsDrawing] = useState(false);
//     const [ctx, setCtx] = useState(null);
//     // State to keep a reference to the original image for clearing annotations
//     const [originalImage, setOriginalImage] = useState(null);

//     // Mock data for demonstration - This effect runs once on component mount.
//     useEffect(() => {
//         const mockSubmissions = [
//             {
//                 _id: '1',
//                 patientName: 'John Doe',
//                 age: 25,
//                 problemDescription: 'Tooth pain in the upper left molar, sensitivity to cold drinks',
//                 originalImageLink: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBmMGYwIi8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzMzMzMzMyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkRlbnRhbCBYLVJheTwvdGV4dD4KPC9zdmc+'
//             },
//             {
//                 _id: '2',
//                 patientName: 'Jane Smith',
//                 age: 32,
//                 problemDescription: 'Bleeding gums and loose tooth in lower jaw',
//                 originalImageLink: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZTBlMGUwIi8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzMzMzMzMyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPk9yYWwgRXhhbTwvdGV4dD4KPC9zdmc+'
//             }
//         ];
//         setSubmissions(mockSubmissions);
//         setMessage('Mock submissions loaded successfully.');
//     }, []);

//     // Effect to set up canvas and load the image when a new submission is selected.
//     useEffect(() => {
//         if (selectedSubmission && selectedSubmission.originalImageLink && canvasRef.current) {
//             const canvas = canvasRef.current;
//             const context = canvas.getContext('2d');
//             setCtx(context);
//             const img = new Image();
//             img.crossOrigin = "anonymous";
//             img.onload = () => {
//                 // Store the original image reference for later use
//                 setOriginalImage(img);
//                 // Set canvas dimensions to match the image
//                 canvas.width = img.width;
//                 canvas.height = img.height;
//                 // Draw the original image on canvas for annotation.
//                 // NOTE: Removed the fillRect() that was causing the black background issue.
//                 context.drawImage(img, 0, 0);
//             };
//             img.src = selectedSubmission.originalImageLink;
//         }
//     }, [selectedSubmission]);

//     // Helper function to get mouse position relative to the canvas
//     const getMousePos = (e) => {
//         const rect = canvasRef.current.getBoundingClientRect();
//         const scaleX = canvasRef.current.width / rect.width;
//         const scaleY = canvasRef.current.height / rect.height;
//         return {
//             x: (e.clientX - rect.left) * scaleX,
//             y: (e.clientY - rect.top) * scaleY
//         };
//     };

//     // Event handler for starting annotation drawing
//     const handleAnnotateStart = (e) => {
//         e.preventDefault();
//         setIsDrawing(true);
//         const { x, y } = getMousePos(e);
//         ctx.beginPath();
//         ctx.moveTo(x, y);
//     };

//     // Event handler for drawing while mouse is moving
//     const handleAnnotateMove = (e) => {
//         if (!isDrawing || !ctx) return;
//         e.preventDefault();
//         const { x, y } = getMousePos(e);
//         ctx.lineTo(x, y);
//         ctx.strokeStyle = '#ef4444'; // Red color for annotations
//         ctx.lineWidth = 3;
//         ctx.stroke();
//     };

//     // Event handler for ending drawing
//     const handleAnnotateEnd = (e) => {
//         e.preventDefault();
//         setIsDrawing(false);
//         if (ctx) ctx.closePath();
//     };

//     // Function to clear all annotations from the canvas
//     const handleClearAnnotation = () => {
//         if (ctx && canvasRef.current && originalImage) {
//             // Clear the entire canvas
//             ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
//             // Redraw the original image to remove annotations
//             ctx.drawImage(originalImage, 0, 0);
//             setMessage('Annotation cleared!');
//         }
//     };

//     // Function to generate and open a PDF report in a new window using browser's print functionality
//     const handleGenerateReport = async () => {
//         setMessage('');
//         if (!selectedSubmission) {
//             setMessage('Please select a submission first.');
//             return;
//         }
//         try {
//             setMessage('Generating PDF...');
//             // Create a new window for the report
//             const reportWindow = window.open('', '_blank');

//             // Get the annotated canvas as a base64 image URL
//             const annotatedImageData = canvasRef.current ? canvasRef.current.toDataURL('image/png') : '';

//             // HTML content for the PDF report with inline styles
//             const reportHTML = `
//                 <!DOCTYPE html>
//                 <html>
//                 <head>
//                     <title>Medical Report - ${selectedSubmission.patientName}</title>
//                     <style>
//                         body {
//                             font-family: Arial, sans-serif;
//                             margin: 40px;
//                             line-height: 1.6;
//                             color: #333;
//                         }
//                         .header {
//                             text-align: center;
//                             border-bottom: 2px solid #333;
//                             padding-bottom: 20px;
//                             margin-bottom: 30px;
//                         }
//                         .patient-details {
//                             background: #f9f9f9;
//                             padding: 20px;
//                             border-radius: 5px;
//                             margin-bottom: 30px;
//                         }
//                         .patient-details h2 {
//                             color: #2563eb;
//                             margin-top: 0;
//                         }
//                         .detail-row {
//                             margin-bottom: 10px;
//                         }
//                         .detail-label {
//                             font-weight: bold;
//                             display: inline-block;
//                             width: 150px;
//                         }
//                         .images-section {
//                             margin-top: 30px;
//                         }
//                         .image-container {
//                             margin: 20px 0;
//                             text-align: center;
//                         }
//                         .image-container img {
//                             max-width: 100%;
//                             height: auto;
//                             border: 1px solid #ddd;
//                             border-radius: 5px;
//                         }
//                         .image-title {
//                             font-weight: bold;
//                             margin-bottom: 10px;
//                         }
//                         /* Styles to hide elements in print view */
//                         @media print {
//                             body { margin: 20px; }
//                             .no-print { display: none; }
//                         }
//                     </style>
//                 </head>
//                 <body>
//                     <div class="header">
//                         <h1>Medical Dental Report</h1>
//                         <p>Generated on: ${new Date().toLocaleDateString()}</p>
//                     </div>
//                     <div class="patient-details">
//                         <h2>Patient Information</h2>
//                         <div class="detail-row">
//                             <span class="detail-label">Patient Name:</span>
//                             <span>${selectedSubmission.patientName}</span>
//                         </div>
//                         <div class="detail-row">
//                             <span class="detail-label">Age:</span>
//                             <span>${selectedSubmission.age} years</span>
//                         </div>
//                         <div class="detail-row">
//                             <span class="detail-label">Problem Description:</span>
//                             <span>${selectedSubmission.problemDescription}</span>
//                         </div>
//                         <div class="detail-row">
//                             <span class="detail-label">Report Date:</span>
//                             <span>${new Date().toLocaleDateString()}</span>
//                         </div>
//                     </div>
//                     <div class="images-section">
//                         <h2>Medical Images</h2>
//                         <div class="image-container">
//                             <div class="image-title">Original Image</div>
//                             <img src="${selectedSubmission.originalImageLink}" alt="Original Medical Image" />
//                         </div>
//                         ${annotatedImageData ? `
//                         <div class="image-container">
//                             <div class="image-title">Annotated Image</div>
//                             <img src="${annotatedImageData}" alt="Annotated Medical Image" />
//                         </div>
//                         ` : ''}
//                     </div>
//                     <div class="no-print" style="margin-top: 40px; text-align: center;">
//                         <button onclick="window.print()" style="background: #2563eb; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; font-size: 16px;">
//                             Print/Save as PDF
//                         </button>
//                         <button onclick="window.close()" style="background: #6b7280; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; font-size: 16px; margin-left: 10px;">
//                             Close
//                         </button>
//                     </div>
//                 </body>
//                 </html>
//             `;
//             reportWindow.document.write(reportHTML);
//             reportWindow.document.close();
//             // Automatically trigger print dialog after a short delay
//             setTimeout(() => {
//                 reportWindow.focus();
//                 reportWindow.print();
//             }, 1000);
//             setMessage('PDF report generated! Print dialog opened in new window.');
//         } catch (err) {
//             setMessage('Failed to generate PDF. Please try again.');
//             console.error('PDF generation error:', err);
//         }
//     };

//     return (
//         <div className="card w-full max-w-6xl mx-auto rounded-xl shadow-lg bg-white p-6 my-8">
//             <div className="flex justify-between items-center mb-6">
//                 <h1 className="text-3xl font-bold text-gray-800">Admin Dashboard</h1>
//             </div>
//             <p className={`text-center mb-4 text-sm font-medium ${message.includes('success') || message.includes('generated') || message.includes('cleared')
//                     ? 'text-green-600' : 'text-red-500'
//                 }`}>
//                 {message}
//             </p>
//             <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
//                 {/* Submission List */}
//                 <div className="lg:col-span-1 rounded-lg shadow-inner bg-gray-50 p-4">
//                     <h2 className="text-xl font-semibold mb-4 text-gray-700">Patient Submissions</h2>
//                     <div className="space-y-3 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-3">
//                         {submissions.length > 0 ? (
//                             submissions.map(sub => (
//                                 <div
//                                     key={sub._id}
//                                     onClick={() => setSelectedSubmission(sub)}
//                                     className={`p-4 rounded-lg cursor-pointer transition-all duration-200 ease-in-out ${selectedSubmission && selectedSubmission._id === sub._id
//                                             ? 'bg-blue-100 border-blue-400 border-2 shadow-md'
//                                             : 'hover:bg-gray-100 border border-gray-200 hover:shadow-sm'
//                                         }`}
//                                 >
//                                     <p className="font-semibold text-gray-800">{sub.patientName}</p>
//                                     <p className="text-sm text-gray-600">Age: {sub.age}</p>
//                                     <p className="text-xs text-gray-500 mt-1">
//                                         {sub.problemDescription.substring(0, 45)}...
//                                     </p>
//                                 </div>
//                             ))
//                         ) : (
//                             <p className="text-gray-500 text-center py-4">No submissions found</p>
//                         )}
//                     </div>
//                 </div>
//                 {/* Main Content Area */}
//                 {selectedSubmission && (
//                     <div className="lg:col-span-2 space-y-6">
//                         <div ref={reportContentRef}>
//                             {/* Patient Details */}
//                             <div className="p-6 border rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 mb-6 shadow-sm">
//                                 <h2 className="text-2xl font-semibold mb-4 text-gray-800">Patient Details</h2>
//                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                                     <div>
//                                         <p className="text-gray-700 mb-2">
//                                             <strong className="text-gray-900">Patient Name:</strong> {selectedSubmission.patientName}
//                                         </p>
//                                         <p className="text-gray-700 mb-2">
//                                             <strong className="text-gray-900">Age:</strong> {selectedSubmission.age} years
//                                         </p>
//                                     </div>
//                                     <div>
//                                         <p className="text-gray-700">
//                                             <strong className="text-gray-900">Problem Description:</strong>
//                                         </p>
//                                         <p className="text-gray-600 mt-1">{selectedSubmission.problemDescription}</p>
//                                     </div>
//                                 </div>
//                             </div>
//                             {/* Images Section */}
//                             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
//                                 {/* Annotation Canvas */}
//                                 <div className="flex flex-col">
//                                     <h3 className="text-lg font-semibold mb-3 text-gray-700">Annotate Image</h3>
//                                     <div className="relative border-2 border-gray-300 rounded-lg overflow-hidden bg-black">
//                                         <canvas
//                                             ref={canvasRef}
//                                             onMouseDown={handleAnnotateStart}
//                                             onMouseMove={handleAnnotateMove}
//                                             onMouseUp={handleAnnotateEnd}
//                                             onMouseLeave={handleAnnotateEnd}
//                                             className="w-full h-auto cursor-crosshair max-h-80 object-contain"
//                                         />
//                                     </div>
//                                     <p className="text-sm text-gray-500 mt-2">Click and drag to draw annotations</p>
//                                 </div>
//                                 {/* Original Image */}
//                                 <div className="flex flex-col">
//                                     <h3 className="text-lg font-semibold mb-3 text-gray-700">Original Image</h3>
//                                     {originalImage && (
//                                         <img
//                                             src={originalImage.src}
//                                             alt="Original Patient Image"
//                                             className="w-full h-auto rounded-lg border-2 border-gray-300 shadow-sm max-h-80 object-contain"
//                                         />
//                                     )}
//                                 </div>
//                             </div>
//                         </div>
//                         {/* Action Buttons */}
//                         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//                             <button
//                                 onClick={() => setMessage('Save functionality requires backend integration.')}
//                                 className="bg-green-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-green-700 transition-colors duration-200 shadow-md hover:shadow-lg"
//                             >
//                                 💾 Save Annotation
//                             </button>
//                             <button
//                                 onClick={handleClearAnnotation}
//                                 className="bg-gray-500 text-white font-semibold py-3 px-4 rounded-lg hover:bg-gray-600 transition-colors duration-200 shadow-md hover:shadow-lg"
//                             >
//                                 🗑️ Clear Annotation
//                             </button>
//                             <button
//                                 onClick={handleGenerateReport}
//                                 className="bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors duration-200 shadow-md hover:shadow-lg"
//                             >
//                                 📄 Generate PDF
//                             </button>
//                         </div>
//                     </div>
//                 )}
//                 {!selectedSubmission && (
//                     <div className="lg:col-span-2 flex items-center justify-center h-96 bg-gray-50 rounded-lg">
//                         <div className="text-center">
//                             <div className="text-6xl mb-4">📋</div>
//                             <p className="text-xl text-gray-600">Select a patient submission to begin</p>
//                         </div>
//                     </div>
//                 )}
//             </div>
//         </div>
//     );
// };

// export default AdminDashboard;

