import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  CircularProgress,
  Chip,
  Divider
} from "@mui/material";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:4000";

const STATUS_COLOR = (status) => {
  switch (status) {
    case "pending": return "warning";
    case "approved": return "success";
    case "rejected": return "error";
    case "read": return "info";
    case "resolved": return "success";
    default: return "default";
  }
};

export default function SupplierRequestsPanel({ showSnack, currentUser }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/messages`);
      const data = await res.json();

      const myRequests = (data || []).filter(
        (m) => m.walletAddress?.toLowerCase() === currentUser?.toLowerCase() && m.requestType !== "admin_reply"
      );

      const replies = (data || []).filter(
        (m) => m.requestType === "admin_reply"
      );

      const consumed = new Set();
      const findReply = (req) => {
        const byParent = replies.filter((r) => r.parentId === req.id);
        if (byParent.length) return byParent.sort((a, b) => a.id - b.id)[0];

        const fallback = replies
          .filter((r) => !consumed.has(r.id) && r.walletAddress === req.walletAddress && r.id > req.id)
          .sort((a, b) => a.id - b.id)[0];
        if (fallback) {
          consumed.add(fallback.id);
          return fallback;
        }
        return null;
      };

      const combined = myRequests
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map((req) => ({ req, reply: findReply(req) }));

      setRows(combined);
    } catch (err) {
      console.error(err);
      showSnack?.("خطا در دریافت درخواست‌ها", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) loadRequests();
  }, [currentUser]);

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: "#fff" }}>
          درخواست‌های ارسال‌شده به ادمین
        </Typography>
        <Chip
          label="درخواست‌های من"
          color="primary"
          sx={{ fontWeight: 600 }}
        />
      </Box>

      {loading ? (
        <CircularProgress sx={{ color: "#fff" }} />
      ) : rows.length === 0 ? (
        <Typography sx={{ color: "#ccc" }}>شما هنوز درخواستی ارسال نکرده‌اید</Typography>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {rows.map(({ req, reply }) => (
            <Paper
              key={req.id}
              sx={{
                p: 2.25,
                borderRadius: 2,
                background: "linear-gradient(145deg, #132235, #182c44)",
                border: "1px solid rgba(255,255,255,0.08)",
                boxShadow: "0 6px 18px rgba(0,0,0,0.25)"
              }}
            >
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                <Typography sx={{ color: "#fff", fontWeight: 700 }}>
                  {req.requestType === "role_change" ? "درخواست تغییر نقش" : "درخواست دیگر"}
                </Typography>
                <Chip
                  label={
                    req.status === "pending"
                      ? "در انتظار بررسی"
                      : req.status === "approved"
                        ? "تأیید شده"
                        : req.status === "rejected"
                          ? "رد شده"
                          : req.status
                  }
                  color={STATUS_COLOR(req.status)}
                  size="small"
                  sx={{ fontWeight: 600 }}
                />
              </Box>

              <Divider sx={{ mb: 1.25, borderColor: "rgba(255,255,255,0.08)" }} />

              <Box sx={{ display: "grid", gap: 0.5 }}>
                {req.targetRole && (
                  <Typography sx={{ color: "#90caf9", fontSize: 13 }}>
                    نقش درخواستی: {req.targetRole}
                  </Typography>
                )}
                <Typography sx={{ color: "#e2e8f0", mt: 0.5 }}>{req.message}</Typography>
                <Typography sx={{ color: "#9aa7b4", fontSize: 12, mt: 0.5 }}>
                  ثبت: {new Date(req.createdAt).toLocaleString("fa-IR")}
                </Typography>
              </Box>

              {reply && (
                <Box
                  sx={{
                    mt: 2,
                    p: 1.6,
                    borderRadius: 2,
                    background: "rgba(76,175,80,0.08)",
                    border: "1px dashed rgba(76,175,80,0.35)"
                  }}
                >
                  <Typography sx={{ color: "#c5e1a5", fontWeight: 700, mb: 0.5 }}>
                    پاسخ ادمین
                  </Typography>
                  <Typography sx={{ color: "#e8f5e9" }}>{reply.message}</Typography>
                  <Typography sx={{ color: "#a5d6a7", fontSize: 12, mt: 0.5 }}>
                    زمان پاسخ: {new Date(reply.createdAt).toLocaleString("fa-IR")}
                  </Typography>
                </Box>
              )}
            </Paper>
          ))}
        </Box>
      )}
    </Box>
  );
}
