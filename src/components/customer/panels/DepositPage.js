import React, { useState, useCallback, useEffect } from "react";
import {
  Box,
  Button,
  TextField,
  CircularProgress,
  Card,
  CardContent,
  Typography,
  Divider
} from "@mui/material";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS , SEPOLIA_HEX} from "../../../constants/constants";
import SupplyChainABI from "../../../contracts/SupplyChainABI.json";

const DepositPage = () => {
  const [amount, setAmount] = useState("");
  const [ethPriceInUsd, setEthPriceInUsd] = useState(null); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(""); 
  const [successMessage, setSuccessMessage] = useState(""); 

  const READ_RPC = "https://ethereum-sepolia-rpc.publicnode.com";

  const fetchLivePrice = useCallback(async () => {
    try {
      const provider = new ethers.providers.JsonRpcProvider(READ_RPC);
      const addr = (CONTRACT_ADDRESS || "").trim();
      if (!ethers.utils.isAddress(addr)) return;

      const contract = new ethers.Contract(addr, SupplyChainABI.abi, provider);
      const rawPrice = await contract.getETHPrice();
      
      const price = parseFloat(rawPrice) / 100000000;
      setEthPriceInUsd(price);
      
      console.log(`%c💵 قیمت اتر در صفحه واریز بروز شد: $${price}`, "color: #ff9800; font-weight: bold;");
    } catch (err) {
      console.error("خطا در دریافت قیمت برای تبدیل واحد:", err);
    }
  }, []);

  useEffect(() => {
    fetchLivePrice();
    const interval = setInterval(fetchLivePrice, 60000);
    return () => clearInterval(interval);
  }, [fetchLivePrice]);

  const showSnack = (message, type = "error") => {
    if (type === "error") {
      setError(message);
      setSuccessMessage("");
    } else {
      setSuccessMessage(message);
      setError("");
    }
  };

  const ensureSepolia = async () => {
    const provider = window.ethereum;
    if (!provider) throw new Error("MetaMask نصب نیست!");
    const chainId = await provider.request({ method: "eth_chainId" });
    if (chainId !== SEPOLIA_HEX) {
      await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: SEPOLIA_HEX }] });
    }
  };

  const getContract = useCallback(async () => {
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    await ensureSepolia();
    const signer = provider.getSigner();
    return { contract: new ethers.Contract(CONTRACT_ADDRESS, SupplyChainABI.abi, signer), signer };
  }, []);

  const depositFunds = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      showSnack("مبلغ وارد شده معتبر نیست", "error");
      return;
    }

    try {
      setLoading(true);
      const { contract, signer } = await getContract();
      const userBalance = await signer.getBalance();
      const amountInWei = ethers.utils.parseEther(amount);

      if (userBalance.lt(amountInWei)) {
        showSnack("موجودی کافی نیست.", "error");
        return;
      }

      const tx = await contract.depositFunds({ value: amountInWei });
      await tx.wait();
      showSnack(`واریز موفقیت‌آمیز: ${amount} ETH`, "success");
      setAmount("");
    } catch (error) {
      console.error(error);
      showSnack("خطا در انجام تراکنش", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      elevation={3}
      sx={{
        borderRadius: 3,
        background: "linear-gradient(135deg, #1e293b 0%, #2d3a48 100%)",
        border: "1px solid rgba(255, 255, 255, 0.2)",
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ pb: 2, borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: "#ffffff" }}>
            واریز وجه به قرارداد
          </Typography>
          <Typography variant="body2" sx={{ color: "#b0bec5" }}>
            نرخ فعلی شبکه: {ethPriceInUsd ? `$${ethPriceInUsd.toLocaleString()}` : "..."}
          </Typography>
        </Box>

        <Divider sx={{ my: 3, opacity: 0.1 }} />

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1, mb: 3 }}>
          <Typography variant="body2" sx={{ fontWeight: 600, color: "#e2e8f0" }}>
            مقدار واریزی (ETH):
          </Typography>
          
          <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
            <Box sx={{ flex: 1 }}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    backgroundColor: "#0f172a",
                    color: "#fff",
                  },
                }}
              />
              
              {amount && !isNaN(amount) && ethPriceInUsd && (
                <Typography variant="caption" sx={{ color: "#00bcd4", mt: 1, fontWeight: "bold", display: "block" }}>
                  ≈ { (parseFloat(amount) * ethPriceInUsd).toLocaleString(undefined, { minimumFractionDigits: 2 }) } دلار آمریکا
                </Typography>
              )}
            </Box>

            <Button
              variant="contained"
              onClick={depositFunds}
              disabled={loading || !amount}
              sx={{
                height: 56,
                minWidth: 100,
                borderRadius: 2,
                fontWeight: "bold",
                background: "linear-gradient(45deg, #00bcd4 30%, #2196f3 90%)",
                "&:hover": { boxShadow: "0 0 20px rgba(0, 188, 212, 0.5)" }
              }}
            >
              {loading ? <CircularProgress size={24} sx={{ color: "#fff" }} /> : "واریز"}
            </Button>
          </Box>
        </Box>

        {error && <Typography color="error" variant="caption">{error}</Typography>}
        {successMessage && <Typography color="primary" variant="caption">{successMessage}</Typography>}
      </CardContent>
    </Card>
  );
};

export default DepositPage;