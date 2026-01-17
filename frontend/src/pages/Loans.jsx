import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, Edit2 } from 'lucide-react';

const Loans = () => {
    const [loans, setLoans] = useState([]);
    const [formData, setFormData] = useState({
        name: '',
        total_amount: '',
        current_balance: '',
        monthly_payment: '',
        interest_rate: ''
    });

    const fetchLoans = async () => {
        try {
            const response = await axios.get('http://localhost:8000/loans/');
            setLoans(response.data);
        } catch (error) {
            console.error('Error fetching loans:', error);
        }
    };

    useEffect(() => {
        fetchLoans();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:8000/loans/', formData);
            fetchLoans();
            setFormData({
                name: '',
                total_amount: '',
                current_balance: '',
                monthly_payment: '',
                interest_rate: ''
            });
        } catch (error) {
            console.error('Error creating loan:', error);
        }
    };

    const handleDelete = async (id) => {
        try {
            await axios.delete(`http://localhost:8000/loans/${id}`);
            fetchLoans();
        } catch (error) {
            console.error('Error deleting loan:', error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">Loans & Debts</h2>
            </div>

            {/* Input Form */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold mb-4">Add New Loan</h3>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-6 gap-4 items-end">
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Loan Name</label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            placeholder="e.g. Home Loan"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Total Amt</label>
                        <input
                            type="number"
                            value={formData.total_amount}
                            onChange={(e) => setFormData({ ...formData, total_amount: e.target.value })}
                            className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Balance</label>
                        <input
                            type="number"
                            value={formData.current_balance}
                            onChange={(e) => setFormData({ ...formData, current_balance: e.target.value })}
                            className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Payment</label>
                        <input
                            type="number"
                            value={formData.monthly_payment}
                            onChange={(e) => setFormData({ ...formData, monthly_payment: e.target.value })}
                            className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Rate (%)</label>
                        <input
                            type="number"
                            step="0.01"
                            value={formData.interest_rate}
                            onChange={(e) => setFormData({ ...formData, interest_rate: e.target.value })}
                            className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            required
                        />
                    </div>
                    <button
                        type="submit"
                        className="md:col-span-6 mt-2 flex items-center justify-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors w-full md:w-auto"
                    >
                        <Plus className="w-5 h-5 mr-1" />
                        Add Loan
                    </button>
                </form>
            </div>

            {/* Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loans.map((loan) => (
                    <div key={loan.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 relative">
                        <button
                            onClick={() => handleDelete(loan.id)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-red-600"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>

                        <h3 className="text-xl font-bold text-gray-900 mb-1">{loan.name}</h3>
                        <p className="text-sm text-gray-500 mb-4">Interest Rate: {loan.interest_rate}%</p>

                        <div className="space-y-3">
                            <div className="flex justify-between">
                                <span className="text-gray-600">Current Balance</span>
                                <span className="font-semibold text-gray-900">${loan.current_balance.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">Original Amount</span>
                                <span className="text-gray-900">${loan.total_amount.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">Monthly Payment</span>
                                <span className="text-gray-900">${loan.monthly_payment.toLocaleString()}</span>
                            </div>

                            {/* Progress Bar */}
                            <div className="pt-2">
                                <div className="flex justify-between text-xs text-gray-500 mb-1">
                                    <span>Progress</span>
                                    <span>{Math.round(((loan.total_amount - loan.current_balance) / loan.total_amount) * 100)}% Paid</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                    <div
                                        className="bg-indigo-600 h-2 rounded-full"
                                        style={{ width: `${((loan.total_amount - loan.current_balance) / loan.total_amount) * 100}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Loans;
