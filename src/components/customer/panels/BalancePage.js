import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  CircularProgress,
  Card,
  CardContent,
  Typography,
  Divider,
  TextField,
  Button,
  Snackbar,
  Alert
} from "@mui/material";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS , SEPOLIA_HEX} from "../../../constants/constants";
import SupplyChainABI from "../../../contracts/SupplyChainABI.json";

const BalancePage = () => {
  const [balance, setBalance] = useState(null);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [ethPriceInUsd, setEthPriceInUsd] = useState(null); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");

  const READ_RPC = "https://ethereum-sepolia-rpc.publicnode.com";

  const showSnack = (message) => {
    setSnackbarMessage(message);
    setOpenSnackbar(true);
  };

  const fetchLivePrice = useCallback(async () => {
    try {
      const provider = new ethers.providers.JsonRpcProvider(READ_RPC);
      const addr = (CONTRACT_ADDRESS || "").trim();
      if (!ethers.utils.isAddress(addr)) return;

      const contract = new ethers.Contract(addr, SupplyChainABI.abi, provider);
      const rawPrice = await contract.getETHPrice();
      const price = parseFloat(rawPrice) / 100000000;
      setEthPriceInUsd(price);
    } catch (err) {
      console.error("خطا در دریافت قیمت دلار:", err);
    }
  }, []);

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
    const addr = (CONTRACT_ADDRESS || "").trim();
    const signer = provider.getSigner();
    return { contract: new ethers.Contract(addr, SupplyChainABI.abi, signer), signer };
  }, []);

  const fetchBalance = async () => {
    try {
      setLoading(true);
      const { contract, signer } = await getContract();
      const userAddress = await signer.getAddress();
      const balanceInWei = await contract.getBalanceOf(userAddress);
      const balanceInEth = ethers.utils.formatEther(balanceInWei);
      setBalance(balanceInEth);
    } catch (error) {
      console.error(error);
      showSnack("خطا در دریافت موجودی");
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) {
      showSnack("مقدار برداشت باید بزرگتر از صفر باشد");
      return;
    }
    try {
      setLoading(true);
      const { contract, signer } = await getContract();
      const amountInWei = ethers.utils.parseEther(withdrawAmount);
      const tx = await contract.withdraw(amountInWei);
      await tx.wait();
      fetchBalance();
      showSnack("برداشت با موفقیت انجام شد");
      setWithdrawAmount("");
      setError("");
    } catch (error) {
      console.error(error);
      setError("خطا در تراکنش یا موجودی ناکافی (رزرو شده)");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBalance();
    fetchLivePrice(); 
  }, []);

  return (
    <Card
      elevation={3}
      sx={{
        borderRadius: 3,
        background: "linear-gradient(135deg, #1e293b 0%, #2d3a48 100%)",
        border: "1px solid rgba(255, 255, 255, 0.2)",
        overflow: "visible",
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", pb: 2, borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: "#ffffff" }}>
            موجودی شما در قرارداد
          </Typography>
        </Box>

        <Box sx={{ py: 4, display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
          {loading && !balance ? (
            <CircularProgress size={30} sx={{ color: "#00bcd4" }} />
          ) : (
            <>
              <Typography variant="h4" sx={{ color: "#fff", fontWeight: 800, fontSize: "1.5rem" }}>
                {balance !== null ? `${balance} ETH` : "0 ETH"}
              </Typography>
              {balance && ethPriceInUsd && (
                <Typography variant="h6" sx={{ color: "#00bcd4", fontWeight: 500, opacity: 0.9 }}>
                  ≈ ${(parseFloat(balance) * ethPriceInUsd).toLocaleString()}
                </Typography>
              )}
            </>
          )}
        </Box>

        <Divider sx={{ mb: 3, opacity: 0.1 }} />

        <Box sx={{ display: "flex", flexDirection: "row", alignItems: "flex-start", gap: 2, mb: 1 }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: "#e2e8f0" }}>
              مبلغ برداشت (ETH):
            </Typography>
            <TextField
              fullWidth
              variant="outlined"
              placeholder="0.0"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  backgroundColor: "#0f172a",
                  color: "#fff",
                },
              }}
            />
            {withdrawAmount && !isNaN(withdrawAmount) && ethPriceInUsd && (
              <Typography variant="caption" sx={{ color: "#00bcd4", mt: 1, fontWeight: "bold", display: "block" }}>
                ≈ ${(parseFloat(withdrawAmount) * ethPriceInUsd).toLocaleString()} دلار
              </Typography>
            )}
          </Box>

          <Button
            variant="contained"
            onClick={handleWithdraw}
            disabled={loading || !withdrawAmount || parseFloat(withdrawAmount) <= 0}
            sx={{
              height: 56,
              minWidth: 120,
              borderRadius: 2,
              fontWeight: 700,
              marginTop: "25px",
              background: "linear-gradient(45deg, #f43f5e 30%, #fb7185 90%)", 
              "&:hover": { boxShadow: "0 4px 15px rgba(244, 63, 94, 0.4)" }
            }}
          >
            {loading ? <CircularProgress size={22} sx={{ color: "#fff" }} /> : "برداشت"}
          </Button>
        </Box>

        {error && <Typography variant="caption" sx={{ color: "#f43f5e", mt: 1, display: "block" }}>{error}</Typography>}

        <Snackbar open={openSnackbar} autoHideDuration={6000} onClose={() => setOpenSnackbar(false)}>
          <Alert severity={error ? "error" : "success"} sx={{ width: "100%" }}>
            {snackbarMessage}
          </Alert>
        </Snackbar>
      </CardContent>
    </Card>
  );
};

export default BalancePage;