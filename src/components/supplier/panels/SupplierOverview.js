import React, { useEffect, useState } from "react";
import { Card, CardContent, Typography, Box, CircularProgress, Chip } from "@mui/material";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS } from "../../../constants/constants";
import SupplyChainABI from "../../../contracts/SupplyChainABI.json";

const ROLE_OPTIONS = [
  { value: "SUPPLIER", label: "تأمین کننده", color: "#e3f2fd" },
  { value: "ADMIN", label: "مدیر سیستم", color: "#ffebee" },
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

export default function SupplierOverview({ loading }) {
  const [supplierAddr, setSupplierAddr] = useState(null);
  const [isMeSupplier, setIsMeSupplier] = useState(false);
  const [contract, setContract] = useState(null);

  useEffect(() => {
    const initContract = async () => {
      if (window.ethereum) {
        try {
          const provider = new ethers.providers.Web3Provider(window.ethereum);
          const signer = provider.getSigner();
          const contractInstance = new ethers.Contract(CONTRACT_ADDRESS, SupplyChainABI.abi, signer);
          setContract(contractInstance);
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
    const checkSupplierStatus = async () => {
      if (!contract) return;

      try {
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        const supplierAddr = accounts[0];
        setSupplierAddr(supplierAddr);

        const roleBytes32 = await contract.getUserRole(supplierAddr);
        const role = fromBytes32(roleBytes32);

        const isSupplier = role === "SUPPLIER";
        setIsMeSupplier(isSupplier);
      } catch (error) {
        console.error("Error checking supplier status:", error);
      }
    };

    checkSupplierStatus();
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
          نمای کلی تامین‌کننده
        </Typography>

        {loading ? (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: "#ffffff" }}>
            <CircularProgress size={20} sx={{ color: "#ffffff" }} />
            <Typography sx={{ color: "#b0bec5" }}>در حال بارگذاری...</Typography>
          </Box>
        ) : (
          <Box sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap" }}>
            <Typography sx={{ color: "#e2e8f0" }}>آدرس تامین‌کننده فعلی:</Typography>

            <Chip
              label={supplierAddr || "—"}
              sx={{
                direction: "ltr",
                color: "#ffffff",
                borderColor: "rgba(255,255,255,0.3)",
                backgroundColor: "rgba(255,255,255,0.08)",
              }}
              variant="outlined"
            />

            <Chip
              color={isMeSupplier ? "success" : "warning"}
              label={isMeSupplier ? "شما تامین‌کننده هستید" : "شما تامین‌کننده نیستید"}
              sx={{
                color: "#ffffff",
                backgroundColor: isMeSupplier ? "rgba(56, 142, 60, 0.25)" : "rgba(255, 160, 0, 0.25)",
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
