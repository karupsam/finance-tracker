import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, FileText } from 'lucide-react';

const Banks = () => {
    const [statements, setStatements] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [uploading, setUploading] = useState(false);

    const fetchData = async () => {
        try {
            const [stmtsRes, txsRes] = await Promise.all([
                axios.get('http://localhost:8000/banks/'),
                axios.get('http://localhost:8000/banks/transactions')
            ]);
            setStatements(stmtsRes.data);
            setTransactions(txsRes.data);
        } catch (error) {
            console.error('Error fetching bank data:', error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        setUploading(true);
        try {
            await axios.post('http://localhost:8000/banks/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            fetchData();
        } catch (error) {
            console.error('Error uploading file:', error);
            alert('Failed to upload PDF');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">Bank Statements</h2>
                <div className="relative">
                    <input
                        type="file"
                        accept=".pdf"
                        onChange={handleFileUpload}
                        className="hidden"
                        id="file-upload"
                        disabled={uploading}
                    />
                    <label
                        htmlFor="file-upload"
                        className={`flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg cursor-pointer hover:bg-indigo-700 transition-colors ${uploading ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                    >
                        <Upload className="w-5 h-5 mr-2" />
                        {uploading ? 'Uploading...' : 'Upload Statement PDF'}
                    </label>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Statements List */}
                <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold mb-4">Uploaded Statements</h3>
                    <div className="space-y-3">
                        {statements.map((stmt) => (
                            <div key={stmt.id} className="flex items-center p-3 bg-gray-50 rounded-lg">
                                <FileText className="w-8 h-8 text-indigo-500 mr-3" />
                                <div>
                                    <p className="text-sm font-medium text-gray-900 truncate">{stmt.filename}</p>
                                    <p className="text-xs text-gray-500">{stmt.upload_date}</p>
                                </div>
                            </div>
                        ))}
                        {statements.length === 0 && (
                            <p className="text-sm text-gray-500 text-center py-4">No statements uploaded yet.</p>
                        )}
                    </div>
                </div>

                {/* Transactions List */}
                <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-6 border-b border-gray-100">
                        <h3 className="text-lg font-semibold">Recent Transactions</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {transactions.map((tx) => (
                                    <tr key={tx.id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{tx.date}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{tx.description}</td>
                                        <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-medium ${tx.amount > 0 ? 'text-green-600' : 'text-gray-900'
                                            }`}>
                                            ${tx.amount.toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Banks;
