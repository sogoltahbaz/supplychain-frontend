import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Box,
  Typography,
  Paper,
  CircularProgress,
  Divider
} from "@mui/material";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS } from "../../../constants/constants";
import SupplyChainABI from "../../../contracts/SupplyChainABI.json";

const ABI = SupplyChainABI.abi;
const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:4000";

export default function CustomerProductRequestsPanel({ currentUser, showSnack }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const getContract = useCallback(async () => {
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    const signer = provider.getSigner();
    return { contract: new ethers.Contract(CONTRACT_ADDRESS, ABI, signer), signer };
  }, []);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      const { contract, signer } = await getContract();
      const me = await signer.getAddress();

      const ids = await contract.getProductsByOwner(me);
      const productIds = ids.map((bn) => Number(bn.toString()));

      let all = [];
      for (const pid of productIds) {
        const res = await fetch(`${API_BASE}/api/messages?productId=${pid}`);
        const data = await res.json();
        all.push(...data);
      }

      all = all.filter(m => m.requestType !== "admin_reply");
      all.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setRequests(all);
    } catch (err) {
      console.error(err);
      showSnack?.("خطا در دریافت درخواست‌ها", "error");
    } finally {
      setLoading(false);
    }
  }, [getContract, showSnack]);

  useEffect(() => {
    if (currentUser) loadRequests();
  }, [currentUser, loadRequests]);

  const grouped = useMemo(() => {
    const groups = {};
    for (const r of requests) {
      if (!groups[r.productId]) groups[r.productId] = [];
      groups[r.productId].push(r);
    }
    return groups;
  }, [requests]);

  return (
    <Box sx={{ p: 3 }} dir="rtl">
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: "#fff" }}>
        درخواست‌های مشتریان برای محصولات من
      </Typography>

      {loading ? (
        <CircularProgress sx={{ color: "#fff" }} />
      ) : requests.length === 0 ? (
        <Typography sx={{ color: "#ccc" }}>
          درخواستی برای محصولات شما ثبت نشده است
        </Typography>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {Object.entries(grouped).map(([pid, reqs]) => (
            <Paper
              key={pid}
              sx={{
                p: 2.5,
                borderRadius: 2,
                background: "linear-gradient(145deg, #132235, #182c44)",
                border: "1px solid rgba(255,255,255,0.08)",
                boxShadow: "0 6px 18px rgba(0,0,0,0.25)"
              }}
            >
              <Typography sx={{ color: "#fff", fontWeight: 700, mb: 1.5 }}>
                🏷️ محصول #{pid}
              </Typography>

              <Divider sx={{ mb: 1.5, borderColor: "rgba(255,255,255,0.1)" }} />

              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                {reqs.map((r) => (
                  <Box
                    key={r.id}
                    sx={{
                      p: 1.5,
                      borderRadius: 1.5,
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)"
                    }}
                  >
                    <Typography sx={{ color: "#90caf9", fontSize: 13 }}>
                      از: {r.walletAddress}
                    </Typography>
                    <Typography sx={{ color: "#e2e8f0", mt: 0.5 }}>
                      {(r.message || "").replace(/درخواست خرید محصول #\d+/g, "").trim()}
                    </Typography>
                    <Typography sx={{ color: "#9aa7b4", fontSize: 12, mt: 0.5 }}>
                      ثبت: {new Date(r.createdAt).toLocaleString("fa-IR")}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Paper>
          ))}
        </Box>
      )}
    </Box>
  );
}
