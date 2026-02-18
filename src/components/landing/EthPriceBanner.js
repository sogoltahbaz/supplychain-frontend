import React, { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { Box, Typography, CircularProgress } from "@mui/material";
import { Public, Speed } from "@mui/icons-material";
import { CONTRACT_ADDRESS } from "../../constants/constants";
import SupplyChainABI from "../../contracts/SupplyChainABI.json";
import "../../assets/styles/EthPriceBanner.css";

const EthPriceBanner = () => {
  const [dollarPrice, setDollarPrice] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchETHPrice = useCallback(async () => {
    try {
      setLoading(true);
      const RPC_URL = "https://ethereum-sepolia-rpc.publicnode.com";
      const provider = new ethers.providers.JsonRpcProvider(RPC_URL);
      
      const addr = (CONTRACT_ADDRESS || "").trim();
      if (!ethers.utils.isAddress(addr)) {
        console.error("❌ آدرس قرارداد هوشمند معتبر نیست.");
        return;
      }

      const contract = new ethers.Contract(addr, SupplyChainABI.abi, provider);
      
      const rawPrice = await contract.getETHPrice();
      
      const priceInUsd = parseFloat(rawPrice) / 100000000;
      
      console.log(`%c🌐 قیمت زنده اتریوم: $${priceInUsd.toLocaleString()}`, "color: #00bcd4; font-weight: bold; font-size: 14px;");

      if (priceInUsd > 0) {
        setDollarPrice(priceInUsd);
      }
    } catch (error) {
      console.error("🛑 خطا در استعلام قیمت از بلاکچین:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchETHPrice();
    const interval = setInterval(fetchETHPrice, 60000); 
    return () => clearInterval(interval);
  }, [fetchETHPrice]);

  return (
    <Box className="hero-price-section">
      <Box className="main-glass-card">
        <div className="bg-glow-1"></div>
        <div className="bg-glow-2"></div>

        <Box className="banner-internal">
          <Box className="right-info">
            <Box className="oracle-badge">
              <span className="live-dot"></span>
              <Typography className="badge-text">Chainlink Real-time Price</Typography>
            </Box>
            <Typography className="main-title">قیمت جهانی اتریوم</Typography>
            <Typography className="sub-title">تایید شده توسط اوراکل غیرمتمرکز شبکه</Typography>
          </Box>

          <Box className="left-price">
            {loading ? (
              <CircularProgress size={45} sx={{ color: "#00bcd4" }} />
            ) : (
              <Box className="price-display">
                <Box className="toman-row">
                  <Typography className="price-unit-toman" sx={{ marginRight: 1 }}>$</Typography>
                  <Typography className="price-number">
                    {dollarPrice?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Typography>
                </Box>
                <Typography className="dollar-sub-text">
                  USD per ETH (Sepolia Testnet)
                </Typography>
              </Box>
            )}
          </Box>
        </Box>

        <Box className="banner-footer">
          <Box className="footer-item">
            <Speed className="footer-icon" />
            <Typography>Live Updates</Typography>
          </Box>
          <Box className="footer-item">
            <Public className="footer-icon" />
            <Typography>On-chain Verified</Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default EthPriceBanner;