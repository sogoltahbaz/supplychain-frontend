import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { Box as BoxIcon, Truck, CheckCircle, Activity, AlertTriangle, RefreshCw } from 'lucide-react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS } from "../constants/constants";
import SupplyChainABI from "../contracts/SupplyChainABI.json";
import { CircularProgress, Snackbar, Alert, IconButton } from "@mui/material";
import "../assets/styles/Dashboard.css";

const AdvancedDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [advancedStats, setAdvancedStats] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  const fetchData = useCallback(async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      if (!window.ethereum) throw new Error("متامسک یافت نشد!");

      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, SupplyChainABI.abi, provider);

      const data = await contract.getAdvancedStats();

      setAdvancedStats({
        counts: data[0].map(c => Number(c)),
        totalVolume: data[1],
        total: Number(data[2]),
        expiredCount: Number(data[3])
      });
    } catch (error) {
      console.error("Error:", error);
      setSnackbar({ open: true, message: "خطا در دریافت اطلاعات بلاکچین", severity: "error" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="dashboard-loader">
        <CircularProgress size={60} thickness={4} sx={{ color: "#3b82f6" }} />
        <p style={{ marginTop: '20px', color: '#94a3b8' }}>در حال اتصال به شبکه...</p>
      </div>
    );
  }

  const lifecycleData = [
    { name: 'ایجاد شده', value: advancedStats.counts[0], color: '#3b82f6' },
    { name: 'بسته‌بندی', value: advancedStats.counts[1], color: '#8b5cf6' },
    { name: 'در مسیر', value: advancedStats.counts[2] + advancedStats.counts[3], color: '#f59e0b' },
    { name: 'تحویل شده', value: advancedStats.counts[5], color: '#10b981' },
    { name: 'ناموفق/مرجوعی', value: advancedStats.counts[6] + advancedStats.counts[7], color: '#ef4444' },
  ];

  return (
    <div className="dashboard-wrapper">
      <header className="dashboard-header">
        <div>
          <h1 className="header-title">SupplyChain <span className="blue-gradient">Analytics</span></h1>
          <p className="header-subtitle">گزارش جامع عملیات هوشمند بلاکچین</p>
        </div>
        <IconButton onClick={() => fetchData(true)} className={refreshing ? "spin" : ""}>
          <RefreshCw color="#3b82f6" />
        </IconButton>
      </header>

      <div className="stats-grid">
        <StatCard icon={<BoxIcon size={24} />} title="کل محصولات" value={advancedStats.total} color="#3b82f6" />
        <StatCard icon={<Truck size={24} />} title="در حال ترانزیت" value={advancedStats.counts[2] + advancedStats.counts[3]} color="#f59e0b" />
        <StatCard icon={<CheckCircle size={24} />} title="تحویل نهایی" value={advancedStats.counts[5]} color="#10b981" />
        <StatCard icon={<Activity size={24} />} title="گردش مالی (ETH)" value={parseFloat(ethers.utils.formatEther(advancedStats.totalVolume)).toFixed(4)} color="#8b5cf6" />
      </div>

      <div className="charts-container">
        <div className="chart-card">
          <div className="chart-title"><Activity size={18} color="#3b82f6" /> تحلیل چرخه حیات</div>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={lifecycleData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '12px' }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={40}>
                {lifecycleData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <div className="chart-title"><CheckCircle size={18} color="#10b981" /> تفکیک وضعیت نهایی</div>
          <ResponsiveContainer width="100%" height={350}>
            {lifecycleData.some(d => d.value > 0) ? (
              <PieChart>
                <Pie
                  data={lifecycleData.filter(d => d.value > 0)}
                  innerRadius={70}
                  outerRadius={90}
                  paddingAngle={8}
                  dataKey="value"
                  nameKey="name"
                  stroke="none"
                >
                  {lifecycleData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '10px', color: '#fff' }}
                  formatter={(value, name) => [`${value} عدد`, name]}
                />
                <Legend
                  verticalAlign="bottom"
                  align="center"
                  iconType="circle"
                  formatter={(value) => <span style={{ color: '#94a3b8', fontSize: '13px' }}>{value}</span>}
                />
              </PieChart>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#64748b' }}>
                داده‌ای برای نمایش وجود ندارد
              </div>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar({ ...snackbar, open: false })}>
        <Alert severity={snackbar.severity} variant="filled">{snackbar.message}</Alert>
      </Snackbar>
    </div>
  );
};

const StatCard = ({ icon, title, value, color }) => (
  <div className="stat-card">
    <div className="icon-wrapper" style={{ color: color, background: `${color}15` }}>{icon}</div>
    <div className="stat-label">{title}</div>
    <div className="stat-value">{value}</div>
  </div>
);

export default AdvancedDashboard;