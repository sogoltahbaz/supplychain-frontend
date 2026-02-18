import React, { useState } from "react";
import {
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Box,
  CircularProgress,
  Divider,
  Chip
} from "@mui/material";
import { ethers } from "ethers";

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
const isValidAddress = (address) => /^0x[a-fA-F0-9]{40}$/.test((address || "").trim());

export default function QueryRolePanel({ getContract, showSnack }) {
  const [walletAddress, setWalletAddress] = useState("");
  const [userRole, setUserRole] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleQueryRole = async () => {
    const address = walletAddress.trim();
    if (!isValidAddress(address)) {
      showSnack("آدرس کیف پول معتبر نیست", "error");
      return;
    }
    try {
      setIsLoading(true);
      const { contract } = await getContract();
      const roleBytes32 = await contract.getUserRole(address);
      setUserRole(fromBytes32(roleBytes32));
    } catch {
      showSnack("خطا در دریافت نقش کاربر", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const currentRole =
    ROLE_OPTIONS.find((role) => role.value === userRole) ||
    ROLE_OPTIONS.find((role) => role.value === "NONE");

  return (
    <Card
      elevation={3}
      sx={{
        borderRadius: 3,
        background: "linear-gradient(135deg, #1e293b 0%, #2d3a48 100%)",
        border: "1px solid rgba(255, 255, 255, 0.2)",
        overflow: "visible"
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            pb: 2,
            mb: 2,
            borderBottom: "1px solid rgba(255,255,255,0.1)"
          }}
        >
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: "#ffffff" }}>
              بررسی نقش کاربر
            </Typography>
            <Typography variant="body2" sx={{ color: "#b0bec5" }}>
              مشاهده دسترسی‌های کاربران در بلاکچین
            </Typography>
          </Box>
          <Chip
            label={userRole ? "نتیجه آماده" : "در انتظار بررسی"}
            color={userRole ? "success" : "warning"}
            sx={{ fontWeight: 700 }}
          />
        </Box>

        <Divider sx={{ mb: 3, opacity: 0.4 }} />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 160px" },
            gap: 2,
            alignItems: "flex-end",
            mb: 2
          }}
        >
          <Box>
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: "#e2e8f0" }}>
              آدرس کیف پول کاربر
            </Typography>
            <TextField
              fullWidth
              size="medium"
              placeholder="0x742d35Cc6634C0532925a3b844Bc454e4438f44e"
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              inputProps={{
                dir: "ltr",
                style: { fontFamily: "'Roboto Mono', monospace", fontSize: "0.875rem" }
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  backgroundColor: "#1e293b",
                  color: "#fff",
                  "& fieldset": { borderColor: "#b0bec5" },
                  "&:hover fieldset": { borderColor: "#90a4ae" }
                }
              }}
            />
          </Box>

          <Button
            variant="contained"
            onClick={handleQueryRole}
            disabled={isLoading || !walletAddress.trim()}
            sx={{
              height: 48,
              borderRadius: 2,
              fontWeight: 700,
              "&:hover": {
                transform: "translateY(-1px)",
                boxShadow: "0 4px 12px rgba(59,130,246,0.25)"
              },
              transition: "all 0.2s ease"
            }}
          >
            {isLoading ? <CircularProgress size={22} sx={{ color: "#fff" }} /> : "بررسی نقش"}
          </Button>
        </Box>

        {userRole && (
          <Box
            sx={{
              mt: 3,
              p: 3,
              borderRadius: 2,
              bgcolor: currentRole.color,
              display: "flex",
              flexDirection: "column",
              gap: 1
            }}
          >
            <Typography variant="subtitle1" sx={{ color: "#263238" }}>
              نقش کاربر:
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: "bold", color: "#263238" }}>
              {currentRole.label}
            </Typography>
            <Chip
              label={`آدرس: ${walletAddress.substring(0, 6)}...${walletAddress.substring(38)}`}
              sx={{ mt: 0.5, fontFamily: "monospace", bgcolor: "rgba(0,0,0,0.08)", color: "#263238" }}
            />
          </Box>
        )}

        <Box
          sx={{
            mt: 3,
            backgroundColor: "#e3f2fd",
            borderRadius: 2,
            p: 2,
            borderLeft: "4px solid #1976d2"
          }}
        >
          <Typography variant="body2" sx={{ color: "#0d47a1", fontWeight: 600 }}>
            برای بررسی نقش هر کاربر، آدرس کیف پول او را وارد کرده و روی دکمه «بررسی نقش» کلیک کنید.
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}
