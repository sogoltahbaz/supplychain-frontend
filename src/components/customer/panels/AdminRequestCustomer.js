import React, { useState } from "react";
import {
  Box,
  TextField,
  Button,
  Typography,
  CircularProgress,
  Divider,
  Chip,
  Card,
  CardContent,
  Snackbar,
  Alert,
  MenuItem
} from "@mui/material";
import { ADMIN_ADDRESS } from "../../../constants/constants";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:4000";

export default function AdminRequestCustomer({ isMeAdmin, showSnack, currentUser }) {
  const [message, setMessage] = useState("");
  const [requestType, setRequestType] = useState("role_change");
  const [targetRole, setTargetRole] = useState("customer");
  const [loading, setLoading] = useState(false);
  const [snack, setSnack] = useState({ open: false, message: "", severity: "success" });

  const isFormValid = requestType && targetRole && message.trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    setLoading(true);
    try {
      const requestData = {
        walletAddress: currentUser || "",
        requestType,
        targetRole,
        message,
        senderRole: "customer", 
        receiverRole: "admin",  
        adminList: [ADMIN_ADDRESS] 
      };

      console.log("Sending request data:", JSON.stringify(requestData, null, 2));

      const res = await fetch(`${API_BASE}/api/admin/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData)
      });

      const out = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(out?.error || "ارسال درخواست ناموفق بود");
      }

      showSnack?.("درخواست شما با موفقیت برای ادمین ارسال شد.", "success");
      setSnack({ open: true, message: "درخواست با موفقیت ثبت شد", severity: "success" });
      setMessage(""); 

    } catch (error) {
      console.error("Error sending request:", error);
      showSnack?.(error.message || "خطا در ارسال درخواست.", "error");
      setSnack({ open: true, message: "خطا در ارسال درخواست", severity: "error" });
    } finally {
      setLoading(false);
    }
  };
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
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 2, borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: "#ffffff" }}>
              درخواست به ادمین
            </Typography>
            <Typography variant="body2" sx={{ color: "#b0bec5" }}>
              ارسال درخواست برای تغییر نقش / سایر موارد
            </Typography>
          </Box>
          <Chip
            label={isMeAdmin ? "دسترسی ادمین فعال" : "کاربر مشتری"}
            color={isMeAdmin ? "success" : "primary"}
            sx={{ fontWeight: 700 }}
          />
        </Box>

        <Divider sx={{ mb: 3, opacity: 0.4 }} />

        <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", gap: 2, mb: 2 }}>
          <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap" }}>
            <Box sx={{ minWidth: 220, flex: 1 }}>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: "#e2e8f0" }}>
                نوع درخواست
              </Typography>
              <TextField
                select
                fullWidth
                value={requestType}
                onChange={(e) => setRequestType(e.target.value)}
                variant="outlined"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    backgroundColor: "#1e293b",
                    color: "#fff"
                  }
                }}
              >
                <MenuItem value="role_change">تغییر نقش کاربری</MenuItem>
                <MenuItem value="other">سایر درخواست‌ها</MenuItem>
              </TextField>
            </Box>

            {requestType === "role_change" && (
              <Box sx={{ minWidth: 220, flex: 1 }}>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: "#e2e8f0" }}>
                  نقش مورد درخواست
                </Typography>
                <TextField
                  select
                  fullWidth
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  variant="outlined"
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      backgroundColor: "#1e293b",
                      color: "#fff"
                    }
                  }}
                >
                  <MenuItem value="customer">خریدار</MenuItem>
                  <MenuItem value="supplier">تأمین کننده</MenuItem>
                </TextField>
              </Box>
            )}

            <Box sx={{ flex: 1 }}>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={loading || !isFormValid}
                sx={{
                  height: 48,
                  borderRadius: 2,
                  fontWeight: 700,
                  mt: 4,
                  "&:hover": {
                    transform: "translateY(-1px)",
                    boxShadow: "0 4px 12px rgba(25, 118, 210, 0.3)"
                  },
                  transition: "all 0.2s ease"
                }}
              >
                {loading ? <CircularProgress size={22} sx={{ color: "#fff" }} /> : "ارسال درخواست"}
              </Button>
            </Box>
          </Box>

          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: "#e2e8f0" }}>
              توضیحات درخواست
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="لطفاً دلیل / شرح درخواست خود را بنویسید..."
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
      </CardContent>
    </Card>
  );
};
