import React, { useState, useEffect } from 'react';
import { Box, Button, Typography, Paper, Fade, CircularProgress } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import '../assets/styles/WalletLogin.css';
import metamaskIcon from '../assets/photo/metamask.png';
import walletconnectIcon from '../assets/photo/walletconnect.png';
import coinbaseIcon from '../assets/photo/coinbase.svg';
import trustwalletIcon from '../assets/photo/trustwallet.png';
import bravewalletIcon from '../assets/photo/bravewallet.avif';
import rainbowIcon from '../assets/photo/rainbow.png';
import okxIcon from '../assets/photo/okx.png';
import tahoIcon from '../assets/photo/taho.png';
import { connectInjected } from './connectInjected';
import { connectWalletConnect } from './connectWalletConnect';
import { connectCoinbaseInjected } from './connectCoinbase';
import { resolveRole } from './resolveRole';
import { WC_PROJECT_ID } from '../config/env';

const WC_ONLY = new Set(['WalletConnect', 'Trust Wallet', 'Rainbow Wallet']);

const WalletLogin = ({ setWalletAddress }) => {
  const [loadingWallet, setLoadingWallet] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const saved = localStorage.getItem('walletAddress');
    if (saved) setWalletAddress?.(saved);
  }, [setWalletAddress]);

const routeByRole = (roleName) => {
  switch (roleName) {
    case 'NO_ROLE':
      return navigate('/select-role');
    case 'CUSTOMER':
      return navigate('/customer-dashboard'); 
    case 'SUPPLIER':
      return navigate('/supplier-dashboard');
    case 'ADMIN':
      return navigate('/admin'); 
    default:
      return navigate('/');
  }
};

  const afterConnect = async (address, readProvider) => {
    const roleName = await resolveRole(address, readProvider);
    localStorage.setItem('walletAddress', address);
    localStorage.setItem('userRole', roleName);
    setWalletAddress?.(address);
    routeByRole(roleName);
  };

  const handleLogin = async (name) => {
    try {
      setLoadingWallet(name);
      if (WC_ONLY.has(name) && !WC_PROJECT_ID) {
        alert('WalletConnect Project ID تنظیم نشده است.');
        return;
      }

      let res;
      switch (name) {
        case 'MetaMask':
        case 'Brave Wallet':
        case 'OKX Wallet':
        case 'Taho Wallet':
          res = await connectInjected(name.toLowerCase());
          break;
        case 'Coinbase Wallet':
          try {
            res = await connectCoinbaseInjected();
          } catch (e) {
            if (!WC_PROJECT_ID) throw e;
            res = await connectWalletConnect(WC_PROJECT_ID);
          }
          break;
        default:
          res = await connectWalletConnect(WC_PROJECT_ID);
      }

      await afterConnect(res.address, res.provider);
    } catch (e) {
      console.error(e);
      alert(e?.message || 'اتصال کیف‌پول با خطا مواجه شد.');
    } finally {
      setLoadingWallet(null);
    }
  };

  const wallets = [
    { name: 'MetaMask', icon: metamaskIcon },
    { name: 'WalletConnect', icon: walletconnectIcon },
    { name: 'Coinbase Wallet', icon: coinbaseIcon },
    { name: 'Trust Wallet', icon: trustwalletIcon },
    { name: 'Brave Wallet', icon: bravewalletIcon },
    { name: 'Rainbow Wallet', icon: rainbowIcon },
    { name: 'OKX Wallet', icon: okxIcon },
    { name: 'Taho Wallet', icon: tahoIcon },
  ];

  return (
    <Fade in timeout={800}>
      <Box className="wallet-login-wrapper" dir="rtl">
        <Paper elevation={6} className="wallet-login-card">
          <Typography variant="h5" className="wallet-login-title">خوش‌اومدی</Typography>
          <Typography variant="subtitle1" className="wallet-login-subtitle">اول کیف‌پولت رو وصل کن</Typography>
          <Box className="wallet-buttons">
            {wallets.map((wallet) => (
              <Button
                key={wallet.name}
                variant="contained"
                className="wallet-button"
                onClick={() => handleLogin(wallet.name)}
                disabled={loadingWallet !== null || (WC_ONLY.has(wallet.name) && !WC_PROJECT_ID)}
              >
                <div className="wallet-content">
                  <img src={wallet.icon} alt={wallet.name} className="wallet-icon" />
                  {loadingWallet === wallet.name ? (
                    <CircularProgress size={20} color="inherit" />
                  ) : (
                    <span>{wallet.name}</span>
                  )}
                </div>
              </Button>
            ))}
          </Box>
        </Paper>
      </Box>
    </Fade>
  );
};

export default WalletLogin;
