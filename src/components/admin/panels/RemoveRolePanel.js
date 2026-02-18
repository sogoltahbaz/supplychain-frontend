import React, { useState } from "react";
import {
  Card,
  CardContent,
  Typography,
  TextField,
  MenuItem,
  Button,
  Box,
  CircularProgress,
  Divider,
  Chip,
} from "@mui/material";
import { ethers } from "ethers";

const ROLE_OPTIONS = [
  { value: "ADMIN", label: "مدیر سیستم", color: "#ffebee" },
  { value: "SUPPLIER", label: "تأمین کننده", color: "#e3f2fd" },
  { value: "CUSTOMER", label: "خریدار", color: "#e8f5e9" }
];

const isValidAddress = (address) => /^0x[a-fA-F0-9]{40}$/.test((address || "").trim());
const roleToBytes32 = (role) => ethers.utils.id(String(role).toUpperCase());

export default function RemoveRolePanel({ getContract, isMeAdmin, showSnack }) {
  const [walletAddress, setWalletAddress] = useState("");
  const [selectedRole, setSelectedRole] = useState("SUPPLIER");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleRemoveRole = async () => {
    const address = walletAddress.trim();
    if (!isValidAddress(address)) {
      showSnack("آدرس کیف پول معتبر نیست", "error");
      return;
    }
    try {
      setIsProcessing(true);
      const { contract } = await getContract();
      const tx = await contract.removeRole(address, roleToBytes32(selectedRole));
      await tx.wait();
      showSnack(`نقش ${ROLE_OPTIONS.find(r => r.value === selectedRole)?.label} با موفقیت حذف شد`, "success");
      setWalletAddress("");
    } catch (error) {
      const errorMessage = (error?.error?.message || error?.reason || error?.message || "").toLowerCase();
      if (errorMessage.includes("only admin")) {
        showSnack("فقط مدیر سیستم می‌تواند نقش‌ها را حذف کند", "error");
      } else if (errorMessage.includes("does not have role")) {
        showSnack("این کاربر این نقش را ندارد", "warning");
      } else {
        showSnack("خطا در حذف نقش: " + (errorMessage || "خطای ناشناخته"), "error");
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const currentRole = ROLE_OPTIONS.find(role => role.value === selectedRole);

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
              حذف نقش کاربر
            </Typography>
            <Typography variant="body2" sx={{ color: "#b0bec5" }}>
              مدیریت دسترسی‌های کاربران در بلاکچین
            </Typography>
          </Box>
          <Chip
            label={isMeAdmin ? "دسترسی ادمین فعال" : "نیاز به مجوز ادمین"}
            color={isMeAdmin ? "success" : "warning"}
            sx={{ fontWeight: 700 }}
          />
        </Box>

        <Divider sx={{ mb: 3, opacity: 0.4 }} />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 160px" },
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

          <Box>
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: "#e2e8f0" }}>
              انتخاب نقش برای حذف
            </Typography>
            <TextField
              select
              fullWidth
              size="medium"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  backgroundColor: "#1e293b",
                  color: "#fff"
                }
              }}
            >
              {ROLE_OPTIONS.map((role) => (
                <MenuItem key={role.value} value={role.value}>
                  {role.label}
                </MenuItem>
              ))}
            </TextField>
          </Box>

          <Button
            variant="contained"
            color="error"
            onClick={handleRemoveRole}
            disabled={!isMeAdmin || isProcessing || !walletAddress.trim()}
            sx={{
              height: 48,
              borderRadius: 2,
              fontWeight: 700,
              "&:hover": {
                transform: "translateY(-1px)",
                boxShadow: "0 4px 12px rgba(244, 67, 54, 0.3)"
              },
              transition: "all 0.2s ease"
            }}
          >
            {isProcessing ? (
              <CircularProgress size={22} sx={{ color: "#fff" }} />
            ) : (
              "حذف نقش"
            )}
          </Button>
        </Box>

        {!isMeAdmin ? (
          <Box sx={{ backgroundColor: "#fff8e1", borderRadius: 2, p: 2, borderLeft: "4px solid #ffa000" }}>
            <Typography variant="body2" sx={{ color: "#ff6f00", fontWeight: 600 }}>
              برای حذف نقش باید با حساب مدیر سیستم متصل باشید
            </Typography>
          </Box>
        ) : !walletAddress.trim() ? (
          <Box sx={{ backgroundColor: "#e3f2fd", borderRadius: 2, p: 2, borderLeft: "4px solid #1976d2" }}>
            <Typography variant="body2" sx={{ color: "#0d47a1", fontWeight: 600 }}>
              لطفاً آدرس کیف پول کاربر را وارد نمایید
            </Typography>
          </Box>
        ) : !isValidAddress(walletAddress) ? (
          <Box sx={{ backgroundColor: "#ffebee", borderRadius: 2, p: 2, borderLeft: "4px solid #d32f2f" }}>
            <Typography variant="body2" sx={{ color: "#c62828", fontWeight: 600 }}>
              آدرس کیف پول وارد شده معتبر نمی‌باشد
            </Typography>
          </Box>
        ) : (
          <Box sx={{ backgroundColor: "#fff8e1", borderRadius: 2, p: 2, borderLeft: "4px solid #ffa000" }}>
            <Typography variant="body2" sx={{ color: "#ff6f00", fontWeight: 600 }}>
              آماده حذف نقش {currentRole?.label} از کاربر
            </Typography>
            <Typography variant="caption" sx={{ color: "#b26a00", display: "block", mt: 0.5 }}>
              این عمل غیرقابل بازگشت است - پس از تأیید در متامسک، نقش کاربر حذف خواهد شد
            </Typography>
          </Box>
        )}

        {walletAddress.trim() && isValidAddress(walletAddress) && (
          <Box sx={{ mt: 3, p: 3, borderRadius: 2, bgcolor: currentRole?.color || "#f5f5f5" }}>
            <Typography variant="subtitle1" sx={{ color: "#263238" }}>
              نقش انتخابی برای حذف:
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: "bold", mt: 0.5, color: "#263238" }}>
              {currentRole?.label || "نامشخص"}
            </Typography>
            <Chip
              label={`آدرس: ${walletAddress.substring(0, 6)}...${walletAddress.substring(38)}`}
              sx={{ mt: 1, fontFamily: "monospace", bgcolor: "rgba(0,0,0,0.08)", color: "#263238" }}
            />
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
