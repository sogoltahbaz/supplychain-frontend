import { ethers } from "ethers";

export const shortenAddress = (address) =>
  address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "";

export const formatTimestamp = (timestamp) => {
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleDateString("fa-IR") + " " + date.toLocaleTimeString("fa-IR");
};

export const getStatusLabel = (statusCode) => {
  const statuses = {
    0: "ایجاد شده",
    1: "بسته‌بندی شده",
    2: "ارسال به تأمین‌کننده",
    3: "ارسال به مشتری",
    4: "دریافت توسط تأمین‌کننده",
    5: "تحویل به مشتری",
    6: "مرجوع شده",
    7: "منقضی شده",
  };
  return statuses[statusCode] || "نامشخص";
};

export const getStatusColor = (statusCode) => {
  const colors = {
    0: "#f59e0b",
    1: "#f97316",
    2: "#3b82f6",
    3: "#06b6d4",
    4: "#10b981",
    5: "#8b5cf6",
    6: "#ef4444",
    7: "#6b7280",
  };
  return colors[statusCode] || "#9ca3af";
};

export const getStatusIcon = (status) => {
  const code = Number(status);
  switch (code) {
    case 0: return '🌱';
    case 1: return '📦';
    case 2: return '🚛';
    case 3: return '🚚';
    case 4: return '🏗️';
    case 5: return '🏠';
    case 6: return '↩️';
    case 7: return '⏳';
    default: return '✅';
  }
};

export const fileSizeToString = (bytes) => {
  if (bytes < 1024) return bytes + " B";
  const kb = bytes / 1024;
  if (kb < 1024) return kb.toFixed(1) + " KB";
  return (kb / 1024).toFixed(1) + " MB";
};

export const formatPrice = (priceInWei) => {
  if (!priceInWei) return "۰";
  try {
    const etherValue = ethers.utils.formatEther(priceInWei);
    return parseFloat(etherValue).toLocaleString("fa-IR");
  } catch (e) {
    return "خطا";
  }
};