import React, { useEffect, useState } from 'react';
import { api } from '../api';
import {
    PieChart,
    Pie,
    Cell,
    ResponsiveContainer,
    Tooltip as PieTooltip,
    Legend
} from 'recharts';
import {
    ChevronDown,
    MoreHorizontal,
    ArrowUpRight,
    Filter
} from 'lucide-react';

const COLORS = ['#3B82F6', '#2DD4BF', '#A855F7', '#EC4899', '#F97316', '#6366F1', '#10B981', '#F59E0B'];

const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-surface-lighter border border-white/10 p-3 rounded-lg shadow-xl backdrop-blur-md">
                <p className="text-xs font-semibold text-text-muted mb-1 uppercase tracking-wider">{payload[0].name}</p>
                <p className="text-lg font-bold text-white">₹{payload[0].value.toLocaleString('en-IN')}</p>
            </div>
        );
    }
    return null;
};

export default function Dashboard() {
    const [data, setData] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            api.getDashboardSummary(),
            api.getTransactions()
        ]).then(([resSummary, resTx]) => {
            setData(resSummary.data);
            // Get recent 5 transactions (excluding those marked as is_excluded)
            const filteredRecents = resTx.data
                .filter(tx => !tx.is_excluded)
                .slice(0, 5);
            setTransactions(filteredRecents);
            setLoading(false);
        });
    }, []);

    const totalSpend = data.reduce((acc, curr) => acc + curr.total, 0);

    // Mock card data for the second donut (since API might not provide it yet)
    const cardData = [
        { name: 'HDFC Regalia', value: totalSpend * 0.4 },
        { name: 'SBI Card Prime', value: totalSpend * 0.3 },
        { name: 'Kotak Kotak', value: totalSpend * 0.2 },
        { name: 'OneCard', value: totalSpend * 0.08 },
        { name: 'Fi Money', value: totalSpend * 0.02 },
    ];

    if (loading) return (
        <div className="flex items-center justify-center h-[60vh]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-primary"></div>
        </div>
    );

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">

            {/* Page Header */}
            <header className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                        The Spending Matrix <span className="text-text-muted font-light px-2">|</span> <span className="text-text-secondary font-medium">Distribution Hub</span>
                    </h1>
                    <p className="text-text-muted mt-1 text-sm">Premium, high-fidelity personal finance visual, created with Recharts.</p>
                </div>
                <div className="flex gap-3">
                    <button className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm font-medium hover:bg-white/10 transition-colors">
                        <Filter size={16} />
                        <span>Category</span>
                        <ChevronDown size={14} />
                    </button>
                    <button className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm font-medium hover:bg-white/10 transition-colors">
                        <span>Actions</span>
                        <ChevronDown size={14} />
                    </button>
                </div>
            </header>

            {/* Main Charts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* Category Spending Share */}
                <div className="glass-card p-6 flex flex-col h-[400px]">
                    <h3 className="text-lg font-semibold text-white mb-6">Category Spending Share</h3>
                    <div className="flex-1 relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={70}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="total"
                                    nameKey="category"
                                    stroke="none"
                                >
                                    {data.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <PieTooltip content={<CustomTooltip />} />
                                <Legend
                                    layout="vertical"
                                    verticalAlign="middle"
                                    align="right"
                                    iconType="circle"
                                    formatter={(value, entry) => (
                                        <span className="text-text-secondary text-sm ml-2">{value}</span>
                                    )}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute top-1/2 left-[30%] -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                            <p className="text-2xl font-bold text-white">₹{totalSpend.toLocaleString('en-IN')}</p>
                            <p className="text-[10px] text-text-muted uppercase tracking-widest font-semibold mt-1">Total Spent</p>
                        </div>
                    </div>
                </div>

                {/* Card Spending Share */}
                <div className="glass-card p-6 flex flex-col h-[400px]">
                    <h3 className="text-lg font-semibold text-white mb-6">Card Spending Share</h3>
                    <div className="flex-1 relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={cardData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={70}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="value"
                                    nameKey="name"
                                    stroke="none"
                                >
                                    {cardData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                                    ))}
                                </Pie>
                                <PieTooltip content={<CustomTooltip />} />
                                <Legend
                                    layout="vertical"
                                    verticalAlign="middle"
                                    align="right"
                                    iconType="circle"
                                    formatter={(value, entry) => (
                                        <span className="text-text-secondary text-sm ml-2">{value}</span>
                                    )}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute top-1/2 left-[30%] -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                            <p className="text-2xl font-bold text-white">126</p>
                            <p className="text-[10px] text-text-muted uppercase tracking-widest font-semibold mt-1">Transactions</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Transactions Table */}
            <div className="glass-card overflow-hidden">
                <div className="p-6 border-b border-white/5 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-white">Recent Categorized Transactions</h3>
                    <div className="flex gap-2">
                        <button className="p-2 hover:bg-white/5 rounded-lg transition-colors text-text-muted">
                            <ArrowUpRight size={18} />
                        </button>
                        <button className="p-2 hover:bg-white/5 rounded-lg transition-colors text-text-muted">
                            <MoreHorizontal size={18} />
                        </button>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-white/[0.02] text-xs font-semibold text-text-muted uppercase tracking-wider">
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Merchant (normalized name)</th>
                                <th className="px-6 py-4">Account</th>
                                <th className="px-6 py-4">Category</th>
                                <th className="px-6 py-4 text-right">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {transactions.map((tx) => (
                                <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors group">
                                    <td className="px-6 py-4 text-sm text-text-secondary">{tx.transaction_date}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-surface-lighter flex items-center justify-center border border-white/5 text-xs text-accent-orange font-bold">
                                                {tx.normalized_merchant?.charAt(0) || tx.raw_merchant.charAt(0)}
                                            </div>
                                            <span className="text-sm font-medium text-white">{tx.normalized_merchant || tx.raw_merchant}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-text-secondary">{tx.source_account}</td>
                                    <td className="px-6 py-4">
                                        <span className="px-3 py-1 bg-accent-primary/10 text-accent-primary rounded-full text-xs font-medium border border-accent-primary/20">
                                            {tx.category_name}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right text-sm font-bold text-white">₹{tx.amount.toLocaleString('en-IN')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
