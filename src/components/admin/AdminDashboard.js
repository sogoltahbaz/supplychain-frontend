import React, { useCallback, useEffect, useState } from "react";
import {
  Box, Paper, Button, Typography, Snackbar, Alert, CircularProgress, Chip, Divider
} from "@mui/material";
import { ethers } from "ethers";
import "../../assets/styles/AdminDashboard.css";
import SupplyChainABI from "../../contracts/SupplyChainABI.json";
import { CONTRACT_ADDRESS , SEPOLIA_HEX} from "../../constants/constants";
import AdminOverview from "./panels/AdminOverview";
import AssignRolesPanel from "./panels/AssignRolesPanel";
import RemoveRolePanel from "./panels/RemoveRolePanel";
import QueryRolePanel from "./panels/QueryRolePanel";
import ChangeAdminPanel from "./panels/ChangeAdminPanel";
import RequestsPanel from "./panels/RequestsPanel";

const DashboardIcon = () => <span>📊</span>;
const AssignIcon = () => <span>➕</span>;
const RemoveIcon = () => <span>➖</span>;
const QueryIcon = () => <span>🔍</span>;
const AdminIcon = () => <span>👑</span>;

const ABI = SupplyChainABI.abi;
const READ_RPC = "https://rpc.ankr.com/eth_sepolia";
const isValidAddress = (a) => /^0x[a-fA-F0-9]{40}$/.test((a || "").trim());

const NAVS = [
  { key: "overview", label: " نمای کلی ", icon: <DashboardIcon /> },
  { key: "assign", label: "تخصیص نقش", icon: <AssignIcon /> },
  { key: "remove", label: "حذف نقش", icon: <RemoveIcon /> },
  { key: "query", label: "بررسی نقش", icon: <QueryIcon /> },
  { key: "changeAdmin", label: "تغییر ادمین", icon: <AdminIcon /> },
  { key: "requests", label: "درخواست‌های کاربران", icon: <span>📨</span> },
];

export default function AdminDashboard() {
  const [active, setActive] = useState("overview");
  const [adminAddr, setAdminAddr] = useState("");
  const [isMeAdmin, setIsMeAdmin] = useState(false);
  const [loadingTop, setLoadingTop] = useState(true);
  const [currentUser, setCurrentUser] = useState("");
  const [snack, setSnack] = useState({ open: false, message: "", severity: "success" });

  const showSnack = (message, severity = "success") =>
    setSnack({ open: true, message, severity });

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

      const admins = await contract.getAdmins();
      const me = await signer.getAddress();
      setAdminAddr(admins[0]);
      setIsMeAdmin(admins.includes(me));
    } catch (e) {
      console.error(e);
      showSnack("خطا در دریافت اطلاعات ادمین.", "error");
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
        return <AdminOverview adminAddr={adminAddr} isMeAdmin={isMeAdmin} loading={loadingTop} />;
      case "assign":
        return <AssignRolesPanel getContract={getContract} isMeAdmin={isMeAdmin} showSnack={showSnack} />;
      case "remove":
        return <RemoveRolePanel getContract={getContract} isMeAdmin={isMeAdmin} showSnack={showSnack} />;
      case "query":
        return <QueryRolePanel getContract={getContract} showSnack={showSnack} />;
      case "changeAdmin":
        return <ChangeAdminPanel getContract={getContract} isMeAdmin={isMeAdmin} afterChange={loadTop} showSnack={showSnack} />;
      case "requests":
        return <RequestsPanel showSnack={showSnack} />;
      default:
        return null;
    }
  };

  const shortAddr = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "—");

  return (
    <Box className="admin-dash-wrapper" dir="rtl">
      <Box className="admin-topbar">
        <Box className="admin-topbar-inner">
          <Box className="brand">
            <span className="brand-logo">⛓️</span>
            <span className="brand-name">SupplyChain Admin</span>
            <span className="brand-dot" />
          </Box>
          <Box className="top-info">
            <Chip className="net-chip" label="Sepolia" />
            <Chip className={`role-chip ${isMeAdmin ? "ok" : "no"}`} label={isMeAdmin ? "ادمین" : "غیرادمین"} />
            <Chip className="addr-chip" label={shortAddr(currentUser)} sx={{ direction: "ltr" }} />
          </Box>
        </Box>
      </Box>

      <Box className="admin-main-content">
        <Paper className="admin-sidebar" elevation={0} sx={{ borderRadius: 4 }}>
          <Typography variant="h6" className="sidebar-title">دسترسی سریع</Typography>
          <Box className="admin-quick-actions" sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
            {NAVS.map((n) => (
              <Button
                key={n.key}
                className={`admin-quick-btn ${active === n.key ? "active" : ""}`}
                onClick={() => setActive(n.key)}
                startIcon={n.icon}
              >
                {n.label}
              </Button>
            ))}
          </Box>
        </Paper>

        <Box className="admin-panel-content">{renderPanel()}</Box>
      </Box>

      <Snackbar
        open={snack.open}
        autoHideDuration={5000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          severity={snack.severity}
          variant="filled"
          sx={{ width: "100%", alignItems: "center", borderRadius: "12px" }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
