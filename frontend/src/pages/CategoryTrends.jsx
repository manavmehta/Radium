import React, { useEffect, useState } from "react";
import { api } from "../api";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    BarChart,
    Bar,
    Cell,
    PieChart,
    Pie
} from "recharts";
import {
    ChevronDown,
    Settings2,
    Calendar
} from 'lucide-react';

const COLORS = ['#3B82F6', '#2DD4BF', '#A855F7', '#EC4899', '#F97316', '#6366F1', '#10B981', '#F59E0B'];

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-surface-lighter border border-white/10 p-3 rounded-lg shadow-xl backdrop-blur-md">
                <p className="text-xs font-semibold text-text-muted mb-2 uppercase tracking-wider">{label}</p>
                <div className="space-y-1">
                    {payload.map((entry, index) => (
                        <div key={index} className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                            <span className="text-xs text-text-secondary">{entry.name}:</span>
                            <span className="text-xs font-bold text-white">₹{entry.value.toLocaleString('en-IN')}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    }
    return null;
};

export default function CategoryTrends() {
    const [trends, setTrends] = useState([]);
    const [summary, setSummary] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [trendsRes, summaryRes] = await Promise.all([
                    api.getDashboardTrends(),
                    api.getDashboardSummary()
                ]);
                setTrends(trendsRes.data);
                setSummary(summaryRes.data);
            } catch (e) {
                console.error("Error fetching category trends", e);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (loading) return (
        <div className="flex items-center justify-center h-[60vh]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-primary"></div>
        </div>
    );

    const allCategories = [...new Set(trends.flatMap(d => Object.keys(d).filter(k => k !== 'month')))];

    // Mock bar data for Card Usage Comparison
    const barData = trends.map(t => ({
        month: t.month,
        'HDFC Regalia': Math.random() * 50000 + 20000,
        'SBI Card': Math.random() * 30000 + 10000,
        'Kotak': Math.random() * 20000 + 5000,
        'OneCard': Math.random() * 15000 + 2000,
        'FI Money': Math.random() * 5000,
    }));

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">

            {/* Page Header */}
            <header className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white">
                        Spending Intelligence <span className="text-text-muted font-light px-2">&</span> <span className="text-text-secondary font-medium">Comparative Trends</span>
                    </h1>
                    <p className="text-text-muted mt-1 text-sm">Premium, high-fidelity personal finance visual, created with Recharts.</p>
                </div>
                <div className="flex gap-3">
                    <button className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm font-medium hover:bg-white/10 transition-colors">
                        <Calendar size={16} />
                        <span>the Last 6 months</span>
                        <ChevronDown size={14} />
                    </button>
                    <button className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm font-medium hover:bg-white/10 transition-colors text-accent-primary border-accent-primary/20 bg-accent-primary/5">
                        <Settings2 size={16} />
                        <span>Actions</span>
                        <ChevronDown size={14} />
                    </button>
                </div>
            </header>

            {/* Main Trend Chart */}
            <div className="glass-card p-6 h-[500px] flex flex-col">
                <h2 className="text-lg font-semibold text-white mb-6">Category Spending Trends</h2>
                <div className="flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trends} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                            <XAxis
                                dataKey="month"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#64748B', fontSize: 12 }}
                                dy={15}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#64748B', fontSize: 12 }}
                                tickFormatter={(val) => `₹${val.toLocaleString()}`}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend
                                iconType="circle"
                                verticalAlign="top"
                                align="right"
                                wrapperStyle={{ paddingBottom: '30px', fontSize: '12px', color: '#94A3B8' }}
                            />
                            {allCategories.map((cat, idx) => (
                                <Line
                                    key={cat}
                                    type="monotone"
                                    dataKey={cat}
                                    stroke={COLORS[idx % COLORS.length]}
                                    strokeWidth={3}
                                    dot={{ r: 5, strokeWidth: 2, fill: '#12161F' }}
                                    activeDot={{ r: 8, strokeWidth: 0 }}
                                />
                            ))}
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Bottom Row Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Donut Chart Distribution */}
                <div className="glass-card p-6 flex flex-col h-[400px]">
                    <h2 className="text-lg font-semibold text-white mb-6">Category Distribution (Month-on-Month)</h2>
                    <div className="flex-1 flex items-center gap-6">
                        <div className="w-1/2 h-full relative">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={summary}
                                        dataKey="total"
                                        nameKey="category"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={80}
                                        innerRadius={55}
                                        paddingAngle={5}
                                        stroke="none"
                                    >
                                        {summary.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                                <p className="text-xl font-bold text-white">₹{summary.reduce((a, b) => a + b.total, 0).toLocaleString('en-IN')}</p>
                                <p className="text-[10px] text-text-muted uppercase font-semibold">Total Spend</p>
                            </div>
                        </div>
                        <div className="w-1/2 space-y-3">
                            {summary.slice(0, 6).map((s, idx) => (
                                <div key={s.category} className="flex justify-between items-center text-xs">
                                    <div className="flex items-center gap-2 text-text-secondary">
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                                        <span>{s.category}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <span className="font-bold text-white">₹{s.total.toLocaleString()}</span>
                                        <span className={`text-[10px] ${idx % 2 === 0 ? 'text-accent-secondary' : 'text-accent-pink'}`}>
                                            {idx % 2 === 0 ? '↑' : '↓'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Stacked Bar Chart Card Usage */}
                <div className="glass-card p-6 h-[400px] flex flex-col">
                    <h2 className="text-lg font-semibold text-white mb-6">Card Usage Comparison</h2>
                    <div className="flex-1">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={barData} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                                <XAxis
                                    dataKey="month"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#64748B', fontSize: 10 }}
                                />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="HDFC Regalia" stackId="a" fill={COLORS[0]} radius={[0, 0, 0, 0]} barSize={24} />
                                <Bar dataKey="SBI Card" stackId="a" fill={COLORS[1]} />
                                <Bar dataKey="Kotak" stackId="a" fill={COLORS[2]} />
                                <Bar dataKey="OneCard" stackId="a" fill={COLORS[3]} />
                                <Bar dataKey="FI Money" stackId="a" fill={COLORS[4]} radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
}
