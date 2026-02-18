import React, { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS , SEPOLIA_HEX} from "../../constants/constants";
import SupplyChainABI from "../../contracts/SupplyChainABI.json";
import { Box, Typography, CircularProgress, Snackbar, Alert } from "@mui/material";
import '../../assets/styles/StatsSection.css';

const StatsSection = () => {
  const [stats, setStats] = useState({
    registeredProducts: 0,
    transactions: 0,
    activeSuppliers: 0,
    inTransit: 0
  });
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  const READ_RPC = "https://rpc.ankr.com/eth_sepolia";

  const showSnack = (message, severity = "success") =>
    setSnackbar({ open: true, message, severity });

  const ensureSepolia = async () => {
    const provider = window.ethereum;
    if (!provider) throw new Error("MetaMask نصب نیست!");

    const chainId = await provider.request({ method: "eth_chainId" });
    if (chainId !== SEPOLIA_HEX) {
      try {
        await provider.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: SEPOLIA_HEX }],
        });
      } catch (err) {
        if (err.code === 4902 || err?.data?.originalError?.code === 4902) {
          await provider.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: SEPOLIA_HEX,
                chainName: "Sepolia",
                nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
                rpcUrls: [READ_RPC],
                blockExplorerUrls: ["https://sepolia.etherscan.io/"],
              },
            ],
          });
        } else {
          throw err;
        }
      }
    }
  };

  const getContract = useCallback(async () => {
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    await ensureSepolia();
    await provider.send("eth_requestAccounts", []);
    
    const addr = (CONTRACT_ADDRESS || "").trim();
    if (!ethers.utils.isAddress(addr)) throw new Error("CONTRACT_ADDRESS نامعتبر است.");

    const signer = provider.getSigner();
    return new ethers.Contract(addr, SupplyChainABI.abi, signer);
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const contract = await getContract();
      const statsData = await contract.getStats(); 
      
      setStats({
        registeredProducts: statsData[0].toString(),
        transactions: ethers.utils.formatEther(statsData[1].toString()),
        activeSuppliers: statsData[2].toString(),
        inTransit: statsData[3].toString(),
      });
    } catch (error) {
      console.error(error);
      showSnack("خطا در دریافت آمار سیستم", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div className="statsContainer">
      <div className="statsGrid">
        <div className="statCard">
          <div className="statIcon">📦</div>
          <div className="statInfo">
            {loading ? (
              <CircularProgress size={24} sx={{ color: "#00bcd4" }} />
            ) : (
              <Typography variant="h6" sx={{ color: "#00bcd4", fontSize: "1.8rem", fontWeight: 'bold' }}>
                {stats.registeredProducts}
              </Typography>
            )}
            <p>محصولات ثبت‌شده</p>
          </div>
        </div>

        <div className="statCard">
          <div className="statIcon">💎</div>
          <div className="statInfo">
            {loading ? (
              <CircularProgress size={24} sx={{ color: "#00bcd4" }} />
            ) : (
              <Typography variant="h6" sx={{ color: "#00bcd4", fontSize: "1.8rem", fontWeight: 'bold' }}>
                {stats.transactions} <span style={{ fontSize: '1rem' }}>ETH</span>
              </Typography>
            )}
            <p>تراکنش‌های مالی</p>
          </div>
        </div>

        <div className="statCard">
          <div className="statIcon">🏭</div>
          <div className="statInfo">
            {loading ? (
              <CircularProgress size={24} sx={{ color: "#00bcd4" }} />
            ) : (
              <Typography variant="h6" sx={{ color: "#00bcd4", fontSize: "1.8rem", fontWeight: 'bold' }}>
                {stats.activeSuppliers}
              </Typography>
            )}
            <p>تأمین‌کنندگان فعال</p>
          </div>
        </div>

        <div className="statCard">
          <div className="statIcon">🚚</div>
          <div className="statInfo">
            {loading ? (
              <CircularProgress size={24} sx={{ color: "#00bcd4" }} />
            ) : (
              <Typography variant="h6" sx={{ color: "#00bcd4", fontSize: "1.8rem", fontWeight: 'bold' }}>
                {stats.inTransit}
              </Typography>
            )}
            <p>محصولات در حال جابه‌جایی</p>
          </div>
        </div>
      </div>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))} 
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert 
          severity={snackbar.severity} 
          variant="filled" 
          sx={{ width: "100%", alignItems: "center", borderRadius: '12px' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </div>
  );
};

export default StatsSection;