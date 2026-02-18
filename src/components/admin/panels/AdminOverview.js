import React, { useEffect, useState } from "react";
import { Card, CardContent, Typography, Box, CircularProgress, Chip } from "@mui/material";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS } from "../../../constants/constants";
import SupplyChainABI from "../../../contracts/SupplyChainABI.json";

const ROLE_OPTIONS = [
  { value: "ADMIN", label: "مدیر سیستم", color: "#ffebee" },
  { value: "SUPPLIER", label: "تأمین کننده", color: "#e3f2fd" },
  { value: "CUSTOMER", label: "خریدار", color: "#e8f5e9" },
  { value: "NONE", label: "بدون نقش", color: "#f5f5f5" },
  { value: "CUSTOM", label: "نقش سفارشی", color: "#f5f5f5" }
];

const roleToBytes32 = (role) => ethers.utils.id(String(role).toUpperCase());
const fromBytes32 = (b32) => {
  const s = typeof b32 === "string" ? b32 : "";
  if (!s || s === ethers.constants.HashZero) return "NONE";
  for (const r of ROLE_OPTIONS) {
    if (r.value !== "NONE" && r.value !== "CUSTOM" && s === roleToBytes32(r.value)) {
      return r.value;
    }
  }
  return "CUSTOM";
};

export default function AdminOverview({ loading }) {
  const [adminAddr, setAdminAddr] = useState(null);
  const [isMeAdmin, setIsMeAdmin] = useState(false);
  const [contract, setContract] = useState(null);

  useEffect(() => {
    console.log("Page loaded");

    const initContract = async () => {
      if (window.ethereum) {
        try {
          const provider = new ethers.providers.Web3Provider(window.ethereum);
          const signer = provider.getSigner();
          const contractInstance = new ethers.Contract(CONTRACT_ADDRESS, SupplyChainABI.abi, signer);
          setContract(contractInstance);
          console.log("Contract instance:", contractInstance);
        } catch (error) {
          console.error("Error initializing contract:", error);
        }
      } else {
        console.error("MetaMask not found.");
      }
    };

    initContract();
  }, []);

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (!contract) return;

      try {
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        console.log("User accounts:", accounts);
        const adminAddr = accounts[0];
        setAdminAddr(adminAddr);

        const roleBytes32 = await contract.getUserRole(adminAddr);
        console.log("User role (bytes32):", roleBytes32);

        const role = fromBytes32(roleBytes32);
        console.log("Converted role:", role);

        const isAdmin = role === "ADMIN";
        setIsMeAdmin(isAdmin);
      } catch (error) {
        console.error("Error checking admin status:", error);
      }
    };

    checkAdminStatus();
  }, [contract]);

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
        <Typography variant="h6" sx={{ mb: 2, color: "#ffffff", fontWeight: 800 }}>
          نمای کلی
        </Typography>

        {loading ? (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: "#ffffff" }}>
            <CircularProgress size={20} sx={{ color: "#ffffff" }} />
            <Typography sx={{ color: "#b0bec5" }}>در حال بارگذاری...</Typography>
          </Box>
        ) : (
          <Box sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap" }}>
            <Typography sx={{ color: "#e2e8f0" }}>آدرس ادمین فعلی:</Typography>

            <Chip
              label={adminAddr || "—"}
              sx={{
                direction: "ltr",
                color: "#ffffff",
                borderColor: "rgba(255,255,255,0.3)",
                backgroundColor: "rgba(255,255,255,0.08)",
              }}
              variant="outlined"
            />

            <Chip
              color={isMeAdmin ? "success" : "warning"}
              label={isMeAdmin ? "شما ادمین هستید" : "شما ادمین نیستید"}
              sx={{
                color: "#ffffff",
                backgroundColor: isMeAdmin ? "rgba(56, 142, 60, 0.25)" : "rgba(255, 160, 0, 0.25)",
                borderColor: "transparent",
              }}
              variant="outlined"
            />
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
