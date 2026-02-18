import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS } from "../constants/constants";
import SupplyChainABI from "../contracts/SupplyChainABI.json";
import { 
  Box, Typography, CircularProgress, 
  Accordion, AccordionSummary, AccordionDetails, Chip, Avatar
} from '@mui/material';
import { ChevronDown, Package, Clock, User, ArrowRight, Activity, Shield, Hash } from 'lucide-react';

const SupplyChainDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [groupedHistory, setGroupedHistory] = useState({});

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, SupplyChainABI.abi, provider);
      const history = await contract.getFullHistory();

      const groups = {};
      history.forEach(tx => {
        const id = tx.productId.toString();
        if (!groups[id]) groups[id] = [];
        groups[id].push(tx);
      });
      
      Object.keys(groups).forEach(id => groups[id].reverse());
      setGroupedHistory(groups);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  if (loading) return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh" sx={{ bgcolor: '#0f172a' }}>
      <CircularProgress sx={{ color: '#3b82f6' }} />
    </Box>
  );

  return (
    <Box sx={{ 
      p: { xs: 2, md: 4 }, 
      direction: 'rtl', 
      minHeight: '100vh', 
      bgcolor: '#0f172a', 
      color: '#f8fafc' 
    }}>
      
      <Box sx={{ mb: 6, textAlign: 'center' }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#f8fafc', mb: 1 }}>
          <span style={{ color: '#3b82f6' }}>Smart</span> Tracking Logs
        </Typography>
        <Typography variant="body2" sx={{ color: '#94a3b8' }}>
          تاریخچه ثبت شده تراکنش‌ها بر روی دفتر کل توزیع شده
        </Typography>
      </Box>

      <Box sx={{ maxWidth: 850, mx: 'auto' }}>
        {Object.entries(groupedHistory).map(([productId, transactions]) => (
          <Accordion key={productId} sx={{ 
            mb: 2.5, 
            bgcolor: '#1e293b', 
            color: '#f8fafc',
            borderRadius: '16px !important',
            border: '1px solid rgba(255,255,255,0.05)',
            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.3)',
            '&:before': { display: 'none' },
            overflow: 'hidden'
          }}>
            <AccordionSummary 
              expandIcon={<ChevronDown color="#94a3b8" />}
              sx={{ 
                px: 3, 
                '& .MuiAccordionSummary-content': { alignItems: 'center', gap: 2 } 
              }}
            >
              <Avatar sx={{ bgcolor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', width: 42, height: 42 }}>
                <Package size={20} />
              </Avatar>
              
              <Box sx={{ flexGrow: 1 }}>
                <Typography sx={{ fontWeight: 700, fontSize: '1rem' }}>
                  کالا شماره <span style={{ color: '#3b82f6' }}>#{productId}</span>
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {transactions.length} عملیات ثبت شده
                </Typography>
              </Box>

              <Chip 
                label={transactions[0].statusAt} 
                size="small"
                sx={{ 
                  bgcolor: 'rgba(16, 185, 129, 0.1)', 
                  color: '#10b981', 
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: '1px solid rgba(16, 185, 129, 0.2)'
                }} 
              />
            </AccordionSummary>

            <AccordionDetails sx={{ p: 0, bgcolor: 'rgba(15, 23, 42, 0.4)' }}>
              {transactions.map((tx, idx) => (
                <Box key={idx} sx={{ 
                  p: 3, 
                  position: 'relative',
                  borderTop: '1px solid rgba(255,255,255,0.05)',
                  transition: 'background 0.3s',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' }
                }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ 
                        width: 8, height: 8, borderRadius: '50%', 
                        bgcolor: idx === 0 ? '#3b82f6' : '#475569',
                        boxShadow: idx === 0 ? '0 0 10px #3b82f6' : 'none'
                      }} />
                      <Typography sx={{ fontWeight: 600, fontSize: '0.95rem' }}>{tx.action}</Typography>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>({tx.statusAt})</Typography>
                    </Box>
                    <Typography variant="caption" sx={{ color: '#475569', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Clock size={12} /> {new Date(tx.timestamp * 1000).toLocaleTimeString('fa-IR')}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <User size={14} color="#3b82f6" />
                      <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                        عامل: <span style={{ color: '#cbd5e1', fontFamily: 'monospace' }}>{tx.actor.substring(0, 8)}...</span>
                      </Typography>
                    </Box>

                    {tx.from !== ethers.constants.AddressZero && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ArrowRight size={14} color="#3b82f6" />
                        <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                          جابجایی از: <span style={{ color: '#cbd5e1', fontFamily: 'monospace' }}>{tx.from.substring(0, 6)}...</span>
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </Box>
              ))}
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>
    </Box>
  );
};

export default SupplyChainDashboard;