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

export default function MyRequestsPanel({ currentUser, showSnack }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRequests = async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/messages`);
      const data = await res.json();

      const mine = (data || []).filter(
        (m) => (m.walletAddress || "").toLowerCase() === (currentUser || "").toLowerCase()
      );

      const requests = mine
        .filter((m) => m.requestType !== "admin_reply")
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const replies = mine
        .filter((m) => m.requestType === "admin_reply")
        .sort((a, b) => a.id - b.id);

      const repliesByParent = new Map();
      for (const rep of replies) {
        if (rep.parentId) {
          if (!repliesByParent.has(rep.parentId)) repliesByParent.set(rep.parentId, []);
          repliesByParent.get(rep.parentId).push(rep);
        }
      }

      const consumed = new Set();
      const findReply = (req) => {
        if (repliesByParent.has(req.id)) {
          const arr = repliesByParent.get(req.id).filter(r => !consumed.has(r.id));
          if (arr.length) {
            consumed.add(arr[0].id);
            return arr[0];
          }
        }
        for (const r of replies) {
          if (!consumed.has(r.id) && r.id > req.id) {
            consumed.add(r.id);
            return r;
          }
        }
        return null;
      };

      setRows(requests.map((req) => ({ req, reply: findReply(req) })));
    } catch (e) {
      console.error(e);
      showSnack?.("خطا در دریافت درخواست‌های شما", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [currentUser]);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: "#fff" }}>
        درخواست‌های من
      </Typography>

      {loading ? (
        <CircularProgress sx={{ color: "#fff" }} />
      ) : rows.length === 0 ? (
        <Typography sx={{ color: "#ccc" }}>
          {currentUser ? "هیچ درخواستی ثبت نکرده‌اید" : "برای مشاهده، ابتدا وارد کیف پول شوید"}
        </Typography>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {rows.map(({ req, reply }) => (
            <Paper
              key={req.id}
              sx={{
                p: 2,
                borderRadius: 2,
                background: "#1e293b",
                border: "1px solid rgba(255,255,255,0.1)"
              }}
            >
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                <Typography sx={{ color: "#fff", fontWeight: 600 }}>
                  {req.requestType === "role_change" ? "درخواست تغییر نقش" : "درخواست دیگر"}
                </Typography>
                <Chip label={req.status} color={STATUS_COLOR(req.status)} size="small" />
              </Box>

              <Divider sx={{ mb: 1, borderColor: "rgba(255,255,255,0.1)" }} />

              <Box sx={{ display: "grid", gap: 0.5 }}>
                {req.requestType === "role_change" && req.targetRole && (
                  <Typography sx={{ color: "#90caf9", fontSize: 13 }}>
                    نقش درخواستی: {req.targetRole === "customer" ? "خریدار" : req.targetRole === "supplier" ? "تأمین‌کننده" : req.targetRole}
                  </Typography>
                )}

                <Typography sx={{ color: "#ccc" }}>
                  {req.message}
                </Typography>
                <Typography sx={{ color: "#9aa7b4", fontSize: 12, mt: 0.5 }}>
                  ثبت: {new Date(req.createdAt).toLocaleString("fa-IR")}
                </Typography>
              </Box>

              {reply ? (
                <>
                  <Divider sx={{ my: 1.5, borderColor: "rgba(255,255,255,0.1)" }} />
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: 1.5,
                      backgroundColor: "rgba(255,255,255,0.06)",
                      border: "1px dashed rgba(255,255,255,0.15)"
                    }}
                  >
                    <Typography sx={{ color: "#c5e1a5", fontWeight: 600, mb: 0.5 }}>
                      پاسخ ادمین
                    </Typography>
                    <Typography sx={{ color: "#e0e0e0" }}>{reply.message}</Typography>
                    <Typography sx={{ color: "#9aa7b4", fontSize: 12, mt: 0.5 }}>
                      زمان پاسخ: {new Date(reply.createdAt).toLocaleString("fa-IR")}
                    </Typography>
                  </Box>
                </>
              ) : (
                <Typography sx={{ color: "#b0bec5", fontSize: 13, mt: 1 }}>
                  {req.status === "pending" ? "در انتظار بررسی ادمین…" : "—"}
                </Typography>
              )}
            </Paper>
          ))}
        </Box>
      )}
    </Box>
  );
}
