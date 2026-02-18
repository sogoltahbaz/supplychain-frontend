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

const isValidAddress = (address) => /^0x[a-fA-F0-9]{40}$/.test((address || "").trim());

export default function ChangeAdminPanel({ getContract, isMeAdmin, afterChange, showSnack }) {
  const [newAdminAddress, setNewAdminAddress] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleAdminTransfer = async () => {
    const address = newAdminAddress.trim();
    if (!isValidAddress(address)) {
      showSnack("آدرس کیف پول معتبر نیست", "error");
      return;
    }
    try {
      setIsProcessing(true);
      const { contract } = await getContract();
      const tx = await contract.changeAdmin(address);
      await tx.wait();
      showSnack("مدیر سیستم با موفقیت تغییر کرد", "success");
      setNewAdminAddress("");
      afterChange?.();
    } catch (error) {
      const errorMessage = (error?.error?.message || error?.reason || error?.message || "").toLowerCase();
      if (errorMessage.includes("only admin")) {
        showSnack("فقط مدیر فعلی می‌تواند این عمل را انجام دهد", "error");
      } else {
        showSnack("خطا در انتقال مدیریت: " + (errorMessage || "خطای ناشناخته"), "error");
      }
    } finally {
      setIsProcessing(false);
    }
  };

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
              انتقال مدیریت سیستم
            </Typography>
            <Typography variant="body2" sx={{ color: "#b0bec5" }}>
              تغییر مالکیت قرارداد هوشمند به آدرس جدید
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
            gridTemplateColumns: { xs: "1fr", md: "1fr 160px" },
            gap: 2,
            alignItems: "flex-end",
            mb: 2
          }}
        >
          <Box>
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: "#e2e8f0" }}>
              آدرس کیف پول مدیر جدید
            </Typography>
            <TextField
              fullWidth
              size="medium"
              placeholder="0x742d35Cc6634C0532925a3b844Bc454e4438f44e"
              value={newAdminAddress}
              onChange={(e) => setNewAdminAddress(e.target.value)}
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
            color="error"
            onClick={handleAdminTransfer}
            disabled={!isMeAdmin || isProcessing || !newAdminAddress.trim()}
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
            {isProcessing ? <CircularProgress size={22} sx={{ color: "#fff" }} /> : "انتقال مدیریت"}
          </Button>
        </Box>

        {!isMeAdmin ? (
          <Box sx={{ backgroundColor: "#fff8e1", borderRadius: 2, p: 2, borderLeft: "4px solid #ffa000" }}>
            <Typography variant="body2" sx={{ color: "#ff6f00", fontWeight: 600 }}>
              فقط مدیر فعلی سیستم می‌تواند این عمل را انجام دهد
            </Typography>
            <Typography variant="caption" sx={{ color: "#b26a00", display: "block", mt: 0.5 }}>
              برای انتقال مدیریت باید با حساب مدیر فعلی متصل باشید
            </Typography>
          </Box>
        ) : !newAdminAddress.trim() ? (
          <Box sx={{ backgroundColor: "#e3f2fd", borderRadius: 2, p: 2, borderLeft: "4px solid #1976d2" }}>
            <Typography variant="body2" sx={{ color: "#0d47a1", fontWeight: 600 }}>
              لطفاً آدرس کیف پول مدیر جدید را وارد نمایید
            </Typography>
          </Box>
        ) : !isValidAddress(newAdminAddress) ? (
          <Box sx={{ backgroundColor: "#ffebee", borderRadius: 2, p: 2, borderLeft: "4px solid #d32f2f" }}>
            <Typography variant="body2" sx={{ color: "#c62828", fontWeight: 600 }}>
              آدرس کیف پول وارد شده معتبر نمی‌باشد
            </Typography>
          </Box>
        ) : (
          <Box sx={{ backgroundColor: "#e8f5e9", borderRadius: 2, p: 2, borderLeft: "4px solid #388e3c" }}>
            <Typography variant="body2" sx={{ color: "#2e7d32", fontWeight: 600 }}>
              آماده ثبت تراکنش انتقال مدیریت
            </Typography>
            <Typography variant="caption" sx={{ color: "#689f38", display: "block", mt: 0.5 }}>
              این عمل غیرقابل بازگشت است - پس از تأیید در متامسک، مدیریت سیستم منتقل خواهد شد
            </Typography>
          </Box>
        )}

        <Box
          sx={{
            mt: 3,
            p: 2,
            borderRadius: 2,
            backgroundColor: "#1e293b",
            borderLeft: "4px solid #ffa000"
          }}
        >
          <Typography variant="body2" sx={{ color: "#cfd8dc" }}>
            این عمل تمام دسترسی‌های مدیریتی را به آدرس جدید منتقل می‌کند. پس از انتقال، شما دیگر دسترسی مدیریتی نخواهید داشت. از صحت آدرس وارد شده اطمینان حاصل کنید.
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}
