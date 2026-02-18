import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  CircularProgress,
  Chip,
  Divider,
  TextField,
  Button
} from "@mui/material";
import { ADMIN_ADDRESS } from "../../../constants/constants";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:4000";

const STATUS_COLOR = (status) => {
  switch (status) {
    case "pending":
      return "warning";
    case "approved":
      return "success";
    case "rejected":
      return "error";
    case "read":
      return "info";
    case "resolved":
      return "success";
    default:
      return "default";
  }
};

export default function RequestsPanel({ showSnack }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyInputs, setReplyInputs] = useState({});
  const [adminAddress, setAdminAddress] = useState(ADMIN_ADDRESS);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/admin/messages?senderRole=customer&receiverRole=admin&adminAddress=${adminAddress}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(`خطا در ارسال درخواست: ${res.statusText}`);
      }

      if (!Array.isArray(data)) {
        throw new Error("داده‌های دریافتی از API آرایه نیستند");
      }

      const requests = data.filter((m) => m.requestType !== "admin_reply");
      const replies = data.filter((m) => m.requestType === "admin_reply");

      const repliesByParent = new Map();
      for (const rep of replies) {
        const pid = rep.parentId || null;
        if (pid) {
          if (!repliesByParent.has(pid)) repliesByParent.set(pid, []);
          repliesByParent.get(pid).push(rep);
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
  }, [adminAddress]);

  const handleAction = async (id, status, defaultMsg) => {
    try {
      const adminReplyText = (replyInputs[id] || "").trim() || defaultMsg;
      await fetch(`${API_BASE}/api/messages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminReplyText }) 
      });

      setReplyInputs((s) => {
        const n = { ...s };
        delete n[id];
        return n;
      });

      showSnack?.("وضعیت درخواست به‌روزرسانی شد", "success");
      loadRequests();
    } catch (err) {
      console.error(err);
      showSnack?.("خطا در به‌روزرسانی وضعیت", "error");
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: "#fff" }}>
          درخواست‌های ارسالی کاربران
        </Typography>
        <Button
          onClick={loadRequests}
          variant="outlined"
          sx={{
            color: "#90caf9",
            borderColor: "rgba(144,202,249,0.5)",
            "&:hover": { borderColor: "#90caf9", background: "rgba(144,202,249,0.08)" },
            borderRadius: 2
          }}
        >
          بروزرسانی
        </Button>
      </Box>

      {loading ? (
        <CircularProgress sx={{ color: "#fff" }} />
      ) : rows.length === 0 ? (
        <Typography sx={{ color: "#ccc" }}>هیچ درخواستی ثبت نشده است</Typography>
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
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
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
                <Typography sx={{ color: "#90caf9", fontSize: 13 }}>فرستنده: {req.walletAddress}</Typography>
                {req.requestType === "role_change" && req.targetRole && (
                  <Typography sx={{ color: "#90caf9", fontSize: 13 }}>
                    نقش درخواستی: {req.targetRole}
                  </Typography>
                )}
                <Typography sx={{ color: "#e2e8f0", mt: 0.5 }}>{req.message}</Typography>
                <Typography sx={{ color: "#9aa7b4", fontSize: 12, mt: 0.5 }}>
                  ثبت: {new Date(req.createdAt).toLocaleString("fa-IR")}
                </Typography>
              </Box>

              {reply ? (
                <Box
                  sx={{
                    mt: 2,
                    p: 1.6,
                    borderRadius: 2,
                    background: "rgba(76,175,80,0.08)",
                    border: "1px dashed rgba(76,175,80,0.35)"
                  }}
                >
                  <Typography sx={{ color: "#c5e1a5", fontWeight: 700, mb: 0.5 }}>پاسخ ادمین</Typography>
                  <Typography sx={{ color: "#e8f5e9" }}>{reply.message}</Typography>
                  <Typography sx={{ color: "#a5d6a7", fontSize: 12, mt: 0.5 }}>
                    زمان پاسخ: {new Date(reply.createdAt).toLocaleString("fa-IR")}
                  </Typography>
                </Box>
              ) : (
                req.status === "pending" && (
                  <Box
                    sx={{
                      mt: 2,
                      p: 2,
                      borderRadius: 2,
                      background: "linear-gradient(145deg, #0f1b2d, #1a2c44)",
                      border: "1px solid rgba(255,255,255,0.12)",
                      boxShadow: "0 2px 10px rgba(0,0,0,0.3)",
                      display: "grid",
                      gap: 1.5
                    }}
                  >
                    <Typography sx={{ color: "#90caf9", fontWeight: 700 }}>پاسخ به این درخواست (اختیاری)</Typography>

                    <TextField
                      multiline
                      minRows={2}
                      value={replyInputs[req.id] || ""}
                      onChange={(e) =>
                        setReplyInputs((s) => ({ ...s, [req.id]: e.target.value }))
                      }
                      placeholder="متن پیام به کاربر را اینجا بنویسید..."
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          borderRadius: 2,
                          backgroundColor: "#0b1626",
                          color: "#fff",
                          "& fieldset": { borderColor: "rgba(255,255,255,0.15)" },
                          "&:hover fieldset": { borderColor: "#90caf9" },
                          "&.Mui-focused fieldset": { borderColor: "#42a5f5" }
                        }
                      }}
                    />

                    <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        sx={{
                          textTransform: "none",
                          px: 2.25,
                          borderRadius: 2,
                          fontWeight: 700,
                          boxShadow: "0 2px 6px rgba(76,175,80,0.35)"
                        }}
                        onClick={() =>
                          handleAction(
                            req.id,
                            "approved",
                            "درخواست شما توسط ادمین تأیید شد ✅"
                          )
                        }
                      >
                        ✅ تأیید
                      </Button>
                      <Button
                        size="small"
                        variant="contained"
                        color="error"
                        sx={{
                          textTransform: "none",
                          px: 2.25,
                          borderRadius: 2,
                          fontWeight: 700,
                          boxShadow: "0 2px 6px rgba(244,67,54,0.35)"
                        }}
                        onClick={() =>
                          handleAction(
                            req.id,
                            "rejected",
                            "درخواست شما توسط ادمین رد شد ❌"
                          )
                        }
                      >
                        ❌ رد
                      </Button>
                    </Box>
                  </Box>
                )
              )}
            </Paper>
          ))}
        </Box>
      )}
    </Box>
  );
}
