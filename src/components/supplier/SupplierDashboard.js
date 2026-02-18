import React, { useCallback, useEffect, useState } from "react";
import {
  Box, Paper, Button, Typography, Snackbar, Alert, CircularProgress, Chip, Divider
} from "@mui/material";
import { Link } from "react-router-dom";
import { ethers } from "ethers";
import "../../assets/styles/SupplierDashboard.css";
import SupplyChainABI from "../../contracts/SupplyChainABI.json";
import { CONTRACT_ADDRESS , SEPOLIA_HEX} from "../../constants/constants";
import SupplierOverview from "./panels/SupplierOverview";
import AdminRequest from "./panels/AdminRequest";
import SupplierRequestsPanel from "./panels/SupplierRequestsPanel";
import CustomerProductRequestsPanel from "./panels/CustomerProductRequestsPanel";
import ExpiringProductsPanel from "./panels/ExpiringProductsPanel";
import DepositPage from "./../customer/panels/DepositPage";
import BalancePage from "./../customer/panels/BalancePage";

const DashboardIcon = () => <span role="img" aria-label="dashboard">📊</span>;
const CreateIcon = () => <span role="img" aria-label="create">➕</span>;
const MyProductsIcon = () => <span role="img" aria-label="my-products">📋</span>;
const AdminRequestIcon = () => <span role="img" aria-label="admin-request">📨</span>;
const MyRequestsIcon = () => <span role="img" aria-label="my-requests">📝</span>;
const CustomerRequestsIcon = () => <span role="img" aria-label="customer-requests">👥</span>;
const ExpiringProductsIcon = () => <span role="img" aria-label="expiring-products">⏳</span>;
const BalanceIcon = () => <span>💸</span>;

const ABI = SupplyChainABI.abi;
const READ_RPC = "https://rpc.ankr.com/eth_sepolia";
const isValidAddress = (a) => /^0x[a-fA-F0-9]{40}$/.test((a || "").trim());

const NAVS = [
  { key: "overview", label: "نمای کلی", icon: <DashboardIcon /> },
  { key: "createProduct", label: "ایجاد محصول", icon: <CreateIcon /> },
  { key: "myProducts", label: "لیست محصولات", icon: <MyProductsIcon /> },
  { key: "adminRequest", label: "درخواست به ادمین", icon: <AdminRequestIcon /> },
  { key: "myRequests", label: "درخواست‌های من", icon: <MyRequestsIcon /> },
  { key: "customerRequests", label: "درخواست مشتری‌ها", icon: <CustomerRequestsIcon /> },
  { key: "expiringProducts", label: "محصولات نزدیک به انقضا", icon: <ExpiringProductsIcon /> },
  { key: "deposit", label: "واریز پول", icon: <span>💰</span> },
  { key: "balance", label: "موجودی من", icon: <BalanceIcon /> },
];

export default function SupplierDashboard() {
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
        return <SupplierOverview loading={loadingTop} />;
      case "adminRequest":
        return <AdminRequest isMeAdmin={isMeAdmin} showSnack={showSnack} currentUser={currentUser} />;
      case "myRequests":
        return <SupplierRequestsPanel currentUser={currentUser} showSnack={showSnack} />;
      case "customerRequests":
        return <CustomerProductRequestsPanel currentUser={currentUser} showSnack={showSnack} />;
      case "expiringProducts":
        return <ExpiringProductsPanel currentUser={currentUser} showSnack={showSnack} />;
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
          <Typography variant="h6" className="brand-name">SupplyChain Supplier</Typography>
          <Chip
            label={isMeAdmin ? "حساب ادمین" : "حساب تامین کننده"}
            color={isMeAdmin ? "success" : "primary"}
            variant="outlined"
          />
        </Box>
      </Box>

      <Box className="supplier-main-content">
        <Paper className="supplier-sidebar" elevation={0}>
          <Typography variant="h6" className="sidebar-title">دسترسی سریع</Typography>
          <Box className="supplier-quick-actions">
            {NAVS.map((n) => (
              n.key === "createProduct" ? (
                <Button
                  key={n.key}
                  component={Link}
                  to="/createProduct"
                  className={`supplier-quick-btn ${active === n.key ? "active" : ""}`}
                  startIcon={n.icon}
                >
                  {n.label}
                </Button>
              ) : n.key === "myProducts" ? (
                <Button
                  key={n.key}
                  component={Link}
                  to="/my-products"
                  className={`supplier-quick-btn ${active === n.key ? "active" : ""}`}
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
            ))}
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