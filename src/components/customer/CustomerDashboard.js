import React, { useCallback, useEffect, useState } from "react";
import {
  Box, Paper, Button, Typography, Snackbar, Alert, Chip
} from "@mui/material";
import { Link } from "react-router-dom";
import { ethers } from "ethers";
import "../../assets/styles/SupplierDashboard.css"; 
import SupplyChainABI from "../../contracts/SupplyChainABI.json";
import { CONTRACT_ADDRESS , SEPOLIA_HEX} from "../../constants/constants";

import CustomerOverview from "./panels/CustomerOverview";
import AdminRequestCustomer from "./panels/AdminRequestCustomer";
import MyRequestsPanel from "./panels/MyRequestsPanel";
import MyFeedbackPanel from "./panels/MyFeedbackPanel";
import DepositPage from "./panels/DepositPage";
import BalancePage from "./panels/BalancePage";

const DashboardIcon = () => <span>📊</span>;
const AdminRequestIcon = () => <span>📨</span>;
const ListIcon = () => <span>📋</span>;
const FeedbackIcon = () => <span>⭐</span>;
const BalanceIcon = () => <span>💸</span>;

const ABI = SupplyChainABI.abi;
const READ_RPC = "https://rpc.ankr.com/eth_sepolia";
const isValidAddress = (a) => /^0x[a-fA-F0-9]{40}$/.test((a || "").trim());

const NAVS = [
  { key: "overview", label: "نمای کلی", icon: <DashboardIcon /> },
  { key: "adminRequest", label: "درخواست به ادمین", icon: <AdminRequestIcon /> },
  { key: "myRequests", label: "درخواست‌های من", icon: <ListIcon /> }, 
  { key: "myFeedback", label: "امتیازدهی من", icon: <FeedbackIcon /> },
  { key: "myProductsLink", label: "لیست محصولات", icon: <ListIcon />, link: "/my-products" },
  { key: "deposit", label: "واریز پول", icon: <span>💰</span> },
  { key: "balance", label: "موجودی من", icon: <BalanceIcon /> },
];


export default function CustomerDashboard() {
  const [active, setActive] = useState("overview");
  const [loadingTop, setLoadingTop] = useState(true);
  const [currentUser, setCurrentUser] = useState("");
  const [isMeAdmin, setIsMeAdmin] = useState(false);
  const [snack, setSnack] = useState({ open: false, message: "", severity: "success" });

  const showSnack = (message, severity = "success") => setSnack({ open: true, message, severity });

  const ensureSepolia = async () => {
    const provider = window.ethereum;
    if (!provider) throw new Error("MetaMask نصب نیست!");
    const chainId = await provider.request({ method: "eth_chainId" });
    if (chainId !== SEPOLIA_HEX) {
      try {
        await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: SEPOLIA_HEX }] });
      } catch (err) {
        if (err.code === 4902 || err?.data?.originalError?.code === 4902) {
          await provider.request({
            method: "wallet_addEthereumChain",
            params: [{
              chainId: SEPOLIA_HEX,
              chainName: "Sepolia",
              nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
              rpcUrls: [READ_RPC],
              blockExplorerUrls: ["https://sepolia.etherscan.io/"],
            }],
          });
        } else { throw err; }
      }
    }
  };

  const getContract = useCallback(async () => {
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    await ensureSepolia();
    const addr = (CONTRACT_ADDRESS || "").trim();
    if (!isValidAddress(addr)) throw new Error("CONTRACT_ADDRESS نامعتبر است.");
    let code = await provider.getCode(addr);
    if (code === "0x") {
      const read = new ethers.providers.JsonRpcProvider(READ_RPC);
      code = await read.getCode(addr);
    }
    if (code === "0x") throw new Error("قرارداد روی سپولیا یافت نشد.");
    const signer = provider.getSigner();
    const userAddress = await signer.getAddress();
    setCurrentUser(userAddress);
    return { contract: new ethers.Contract(addr, ABI, signer), signer };
  }, []);
const loadTop = useCallback(async () => {
  try {
    setLoadingTop(true);
    const { contract, signer } = await getContract();
    const me = await signer.getAddress();
    const isAdmin = await contract.isAdmin(me);  
    setIsMeAdmin(isAdmin);
  } catch (e) {
    console.error(e);
    showSnack("خطا در دریافت اطلاعات.", "error");
  } finally {
    setLoadingTop(false);
  }
}, [getContract]);


  useEffect(() => {
    loadTop();
    if (window.ethereum) {
      const h = () => loadTop();
      window.ethereum.on?.("accountsChanged", h);
      window.ethereum.on?.("chainChanged", h);
      return () => {
        window.ethereum.removeListener?.("accountsChanged", h);
        window.ethereum.removeListener?.("chainChanged", h);
      };
    }
  }, [loadTop]);


const renderPanel = () => {
  switch (active) {
    case "overview":
      return <CustomerOverview loading={loadingTop} />;
    case "adminRequest":
      return (
        <AdminRequestCustomer
          isMeAdmin={isMeAdmin}
          showSnack={showSnack}
          currentUser={currentUser}
        />
      );
    case "myRequests":
      return <MyRequestsPanel currentUser={currentUser} showSnack={showSnack} />;
    case "myFeedback": 
      return <MyFeedbackPanel currentUser={currentUser} showSnack={showSnack} />;
    case "deposit":
      return <DepositPage currentUser={currentUser} showSnack={showSnack} />;
    case "balance":
      return <BalancePage currentUser={currentUser} showSnack={showSnack} />
    default:
      return null;
  }
};

  return (
    <Box className="supplier-dash-wrapper" dir="rtl">
      <Box className="supplier-topbar">
        <Box className="supplier-topbar-inner">
          <Typography variant="h6" className="brand-name">SupplyChain Customer</Typography>
          <Chip
            label={isMeAdmin ? "حساب ادمین" : "حساب مشتری"}
            color={isMeAdmin ? "success" : "primary"}
            variant="outlined"
          />
        </Box>
      </Box>

      <Box className="supplier-main-content">
        <Paper className="supplier-sidebar" elevation={0}>
          <Typography variant="h6" className="sidebar-title">دسترسی سریع</Typography>
          <Box className="supplier-quick-actions">
            {NAVS.map((n) =>
              n.link ? (
                <Button
                  key={n.key}
                  component={Link}
                  to={n.link}
                  className="supplier-quick-btn"
                  startIcon={n.icon}
                >
                  {n.label}
                </Button>
              ) : (
                <Button
                  key={n.key}
                  onClick={() => setActive(n.key)}
                  className={`supplier-quick-btn ${active === n.key ? "active" : ""}`}
                  startIcon={n.icon}
                >
                  {n.label}
                </Button>
              )
            )}
          </Box>
        </Paper>

        <Box className="supplier-panel-content">
          {renderPanel()}
        </Box>
      </Box>

      <Snackbar
        open={snack.open}
        autoHideDuration={5000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert severity={snack.severity} variant="filled">
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
