import React, { useState } from "react";
import {
  Card,
  CardContent,
  Typography,
  TextField,
  MenuItem,
  Box,
  Button,
  CircularProgress,
  Chip,
  Divider
} from "@mui/material";
import { ethers } from "ethers";
import { motion } from "framer-motion";

const ROLE_OPTIONS = [
  {
    label: "ادمین سیستم",
    value: "ADMIN",
    icon: null,
    color: "#ffebee"
  },
  {
    label: "تأمین‌کننده",
    value: "SUPPLIER",
    icon: null,
    color: "#e3f2fd"
  },
  {
    label: "خریدار",
    value: "CUSTOMER",
    icon: null,
    color: "#e8f5e9"
  },
];

const isValidAddress = (a) => /^0x[a-fA-F0-9]{40}$/.test((a || "").trim());
const roleToBytes32 = (r) => ethers.utils.id(String(r).toUpperCase());

const AnimatedButton = motion(Button);

export default function AssignRolesPanel({ getContract, isMeAdmin, showSnack }) {
  const [addr, setAddr] = useState("");
  const [role, setRole] = useState("SUPPLIER");
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    const target = (addr || "").trim();
    if (!isValidAddress(target)) {
      showSnack("آدرس کیف پول کاربر نامعتبر است", "error");
      return;
    }

    try {
      setBusy(true);
      const { contract } = await getContract();
      const tx = await contract.assignRole(target, roleToBytes32(role));
      await tx.wait();
      showSnack(`نقش ${ROLE_OPTIONS.find(r => r.value === role)?.label} با موفقیت تخصیص یافت`, "success");
      setAddr("");
    } catch (e) {
      const msg = (e?.error?.message || e?.reason || e?.message || "").toLowerCase();
      if (msg.includes("only admin")) {
        showSnack("فقط ادمین اصلی می‌تواند نقش‌ها را مدیریت کند", "error");
      } else if (msg.includes("already has role")) {
        showSnack("این کاربر از قبل این نقش را دارد", "warning");
      } else {
        showSnack("خطا در تخصیص نقش: " + (msg || "خطای ناشناخته"), "error");
      }
    } finally {
      setBusy(false);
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
            borderBottom: "1px solid rgba(255, 255, 255, 0.1)"
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: "#ffffff" }}>
                تخصیص نقش‌های سیستم
              </Typography>
              <Typography variant="body2" sx={{ color: "#b0bec5" }}>
                مدیریت دسترسی‌های کاربران در بلاکچین
              </Typography>
            </Box>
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
              value={addr}
              onChange={(e) => setAddr(e.target.value)}
              inputProps={{
                dir: "ltr",
                style: {
                  fontFamily: "'Roboto Mono', monospace",
                  fontSize: "0.875rem"
                }
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  backgroundColor: "#1e293b",
                  color: "#fff",
                  "& fieldset": {
                    borderColor: "#b0bec5"
                  },
                  "&:hover fieldset": {
                    borderColor: "#90a4ae"
                  }
                }
              }}
            />
          </Box>

          <Box>
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: "#e2e8f0" }}>
              انتخاب نوع نقش
            </Typography>
            <TextField
              select
              fullWidth
              size="medium"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  backgroundColor: "#1e293b",
                  color: "#fff"
                }
              }}
            >
              {ROLE_OPTIONS.map((opt) => (
                <MenuItem
                  key={opt.value}
                  value={opt.value}
                  sx={{ display: "flex", alignItems: "center", gap: 1.5 }}
                >
                  {opt.icon}
                  {opt.label}
                </MenuItem>
              ))}
            </TextField>
          </Box>

          <AnimatedButton
            variant="contained"
            color="primary"
            onClick={onSubmit}
            disabled={!isMeAdmin || busy || !addr.trim()}
            sx={{
              height: 48,
              borderRadius: 2,
              fontWeight: 700
            }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {busy ? (
              <CircularProgress size={22} color="inherit" />
            ) : (
              "ثبت نقش"
            )}
          </AnimatedButton>
        </Box>

        {!isMeAdmin ? (
          <Box
            sx={{
              backgroundColor: "#fff8e1",
              borderRadius: 2,
              p: 2,
              borderLeft: "4px solid #ffa000"
            }}
          >
            <Typography variant="body2" sx={{ color: "#ff6f00", fontWeight: 600 }}>
              ⚠️ برای تخصیص نقش باید با کیف‌پول ادمین اصلی متصل باشید
            </Typography>
          </Box>
        ) : !addr.trim() ? (
          <Box
            sx={{
              backgroundColor: "#e3f2fd",
              borderRadius: 2,
              p: 2,
              borderLeft: "4px solid #1976d2"
            }}
          >
            <Typography variant="body2" sx={{ color: "#0d47a1", fontWeight: 600 }}>
              ℹ️ لطفاً آدرس کیف پول کاربر را وارد کنید
            </Typography>
          </Box>
        ) : !isValidAddress(addr) ? (
          <Box
            sx={{
              backgroundColor: "#ffebee",
              borderRadius: 2,
              p: 2,
              borderLeft: "4px solid #d32f2f"
            }}
          >
            <Typography variant="body2" sx={{ color: "#c62828", fontWeight: 600 }}>
              ❌ آدرس کیف پول وارد شده نامعتبر است
            </Typography>
          </Box>
        ) : (
          <Box
            sx={{
              backgroundColor: "#e8f5e9",
              borderRadius: 2,
              p: 2,
              borderLeft: "4px solid #388e3c"
            }}
          >
            <Typography variant="body2" sx={{ color: "#2e7d32", fontWeight: 600 }}>
              ✅ آماده ثبت تراکنش در بلاکچین
            </Typography>
            <Typography variant="caption" sx={{ color: "#689f38", display: "block", mt: 0.5 }}>
              با کلیک روی دکمه، تراکنش در متاماسک تایید خواهد شد
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
