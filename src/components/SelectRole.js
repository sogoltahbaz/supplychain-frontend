import React, { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Paper, Typography, CircularProgress, Card,
  CardActionArea, CardContent, Divider, Stack
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { ethers } from 'ethers';
import FactoryRoundedIcon from '@mui/icons-material/FactoryRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { toast } from 'react-toastify';

import 'react-toastify/dist/ReactToastify.css';
import SupplyChainABI from '../contracts/SupplyChainABI.json';
import { CONTRACT_ADDRESS } from '../constants/constants';
import "../assets/styles/SelectRole.css";

export default function SelectRole() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [account, setAccount] = useState('');
  const [network, setNetwork] = useState('');
  const [alreadySelected, setAlreadySelected] = useState(false);
  const [hoveredCard, setHoveredCard] = useState(null);

  const shortAddr = useMemo(() => {
    if (!account) return '';
    return `${account.slice(0, 6)}…${account.slice(-4)}`;
  }, [account]);

  useEffect(() => {
    (async () => {
      try {
        if (!window.ethereum) return;
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        await provider.send('eth_requestAccounts', []);
        const signer = provider.getSigner();
        const me = await signer.getAddress();
        setAccount(me);
        const net = await provider.getNetwork();
        setNetwork(net?.name === 'homestead' ? 'Ethereum' : net?.name || `Chain ${net?.chainId}`);

        const contract = new ethers.Contract(CONTRACT_ADDRESS, SupplyChainABI.abi, signer);
        const sel = await contract.hasSelectedRole(me);
        setAlreadySelected(sel);
      } catch (e) {
        console.error('Connection error:', e);
      }
    })();
  }, []);

  const pickRole = async (roleKind) => {
    try {
      if (!window.ethereum) throw new Error('MetaMask یافت نشد!');

      const provider = new ethers.providers.Web3Provider(window.ethereum);
      await provider.send('eth_requestAccounts', []);
      const signer = provider.getSigner();
      const me = await signer.getAddress();

      const contract = new ethers.Contract(CONTRACT_ADDRESS, SupplyChainABI.abi, signer);

      const already = await contract.hasSelectedRole(me);
      if (already) {
        localStorage.setItem('userRole', roleKind);
        navigate('/dashboard');
        toast.success('نقش شما قبلاً انتخاب شده است.', {
          position: "top-center",
          autoClose: 2000,
          style: {
            background: "linear-gradient(to left, #f01e2c, #ee6b6e)",
            color: "black",
            fontFamily: "Vazir",
            fontWeight: "bold",
          }
        });
        return;
      }

      const roleBytes = roleKind === 'SUPPLIER' ? await contract.SUPPLIER() : await contract.CUSTOMER();

      setLoading(true);
      const tx = await contract.selectInitialRole(roleBytes);
      await tx.wait();

      localStorage.setItem('userRole', roleKind);
      navigate('/dashboard');
      toast.success(`${roleKind === 'SUPPLIER' ? 'تأمین‌کننده' : 'مشتری'} با موفقیت انتخاب شد!`, {
        position: "top-center",
        autoClose: 2000,
        style: {
          background: "linear-gradient(to left, #14b8a6, #8b5cf6)",
          color: "black",
          fontFamily: "Vazir",
          fontWeight: "bold",
        }
      });
    } catch (e) {
      console.error(e);

      const message = e?.reason || e?.data?.message || e?.message || 'خطا در انتخاب نقش';

      if (e.code === -32603 && e.message.includes('Non-200 status code: "403"')) {
        toast.error('خطای 403: دسترسی مجاز نیست. لطفاً تنظیمات کیف پول خود را بررسی کنید.', {
          position: "top-center",
          autoClose: 2000,
          style: {
            background: "linear-gradient(to left, #f01e2c, #ee6b6e)",
            color: "black",
            fontFamily: "Vazir",
            fontWeight: "bold",
          }
        });
      } else {
        toast.error(message, {
          position: "top-center",
          autoClose: 2000,
          style: {
            background: "linear-gradient(to left, #f01e2c, #ee6b6e)",
            color: "black",
            fontFamily: "Vazir",
            fontWeight: "bold",
          }
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const RoleCard = ({ title, desc, icon, actionLabel, onSelect, variant }) => (
    <Box
      className={`sr-card-container ${hoveredCard === variant ? 'hovered' : ''}`}
      onMouseEnter={() => setHoveredCard(variant)}
      onMouseLeave={() => setHoveredCard(null)}
      sx={{ position: 'relative' }}
    >
      <Box className={`sr-card-bg sr-card-bg--${variant}`}></Box>
      <Card className={`sr-card sr-card--${variant}`} elevation={0}>
        <CardActionArea disabled={loading} onClick={onSelect} className="sr-card-action">
          <Box className="sr-icon-wrap">
            {icon}
          </Box>
          <CardContent>
            <Typography variant="h6" className="sr-card-title">{title}</Typography>
            <Typography variant="body2" className="sr-card-desc">{desc}</Typography>
            <Button
              className="sr-cta"
              variant={variant === 'supplier' ? 'contained' : 'outlined'}
              disabled={loading}
              endIcon={!loading ? <CheckCircleRoundedIcon /> : null}
              sx={{
                '& .MuiButton-endIcon': {
                  marginRight: '4px',
                }
              }}
            >
              {loading ? <CircularProgress size={18} /> : actionLabel}
            </Button>
          </CardContent>
        </CardActionArea>
      </Card>
    </Box>
  );

  return (
    <Box className="selectRole-root">
      <Box className="sr-center">
        <Paper className="sr-panel" elevation={0}>
          <Box className="sr-panel-inner">
            <Typography variant="h5" className="sr-title">
              نقش خود را انتخاب کنید
            </Typography>
            <Typography variant="body2" className="sr-subtitle">
              برای شروع کار در سیستم زنجیره تأمین، لطفاً نقش اولیه خود را انتخاب نمایید.
              <br />
              <small>(این انتخاب اولیه تنها یک بار انجام می‌شود)</small>
            </Typography>

            <Box className="sr-grid">
              <RoleCard
                variant="supplier"
                title="تأمین‌کننده"
                desc="ایجاد محصولات جدید، ثبت اطلاعات زنجیره تأمین و مدیریت موجودی"
                actionLabel="انتخاب به عنوان تأمین‌کننده"
                icon={<FactoryRoundedIcon className="sr-icon" />}
                onSelect={() => pickRole('SUPPLIER')}
              />

              <RoleCard
                variant="customer"
                title="مشتری"
                desc="پیگیری سفارشات، تأیید اصالت کالا و مشاهده سوابق تراکنش‌ها"
                actionLabel="انتخاب به عنوان مشتری"
                icon={<StorefrontRoundedIcon className="sr-icon" />}
                onSelect={() => pickRole('CUSTOMER')}
              />
            </Box>

            <Divider className="sr-divider" />
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}
