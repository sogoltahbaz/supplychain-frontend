import React, { useEffect, useState, useMemo } from "react";
import { Box, Typography, CircularProgress, Chip, List, ListItem, ListItemText } from "@mui/material";
import { useParams } from "react-router-dom";
import { shortenAddress, formatTimestamp, getStatusLabel } from "./utils";
import {
  Inventory,
  Tag,
  Public,
  Event,
  Person,
  CheckCircle,
  LocalShipping,
  Warning,
  Store,
  Verified,
  Description,
  AcUnit,
  MonetizationOn
} from "@mui/icons-material";
import "../assets/styles/ProductDetails.css";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS , SEPOLIA_HEX} from "../constants/constants";
import SupplyChainABI from "../contracts/SupplyChainABI.json";

const ABI = SupplyChainABI.abi;
const READ_RPC = "https://rpc.ankr.com/eth_sepolia";

const isValidAddress = (addr) => /^0x[a-fA-F0-9]{40}$/.test((addr || "").trim());
const ipfsToHttp = (uri) =>
  uri?.startsWith("ipfs://") ? `https://ipfs.io/ipfs/${uri.replace("ipfs://", "")}` : uri || "";

const normalizeStatus = (s) => {
  if (typeof s === 'number') return s;
  const x = String(s).toLowerCase();
  
  if (x.includes("created")) return 0;
  if (x.includes("packed")) return 1;
  if (x.includes("shippedtosupplier")) return 2;
  if (x.includes("shippedtocustomer")) return 3;
  if (x.includes("receivedbysupplier")) return 4;
  if (x.includes("deliveredtocustomer")) return 5; 
  if (x.includes("returned")) return 6;
  if (x.includes("expired")) return 7;
  
  return 7; 
};

const getStatusColor = (status) => {
  switch (status) {
    case 0: return "#f59e0b";
    case 1: return "#f97316";
    case 2: return "#3b82f6";
    case 3: return "#10b981";
    case 4: return "#8b5cf6";
    case 5: return "#ef4444";
    case 6: return "#9ca3af";
    default: return "#9ca3af";
  }
};

const formatToman = (val) => {
  try {
    const n = typeof val === "string" ? Number(val) : Number(val || 0);
    return n.toLocaleString("fa-IR");
  } catch {
    return String(val || 0);
  }
};

const formatDateOnly = (ts) => {
  try {
    const d = new Date(Number(ts) * 1000);
    return d.toLocaleDateString("fa-IR");
  } catch {
    return "—";
  }
};

const ProductDetails = () => {
  const { code } = useParams();
  const productId = useMemo(() => Number(code), [code]);

  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState(null);
  const [steps, setSteps] = useState([]);
  const [docs, setDocs] = useState([]);

  const [feedbacks, setFeedbacks] = useState([]);
  const [loadingFeedbacks, setLoadingFeedbacks] = useState(true);

  const [ratings, setRatings] = useState({ average: 0, details: [] });

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const feedbackResponse = await fetch(`/api/feedbacks/${productId}`);
        const feedbackData = await feedbackResponse.json();
        if (!cancelled) {
          setFeedbacks(feedbackData);
        }
      } catch (err) {
        console.error("Error fetching feedbacks:", err);
      } finally {
        if (!cancelled) {
          setLoadingFeedbacks(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [productId]);

  useEffect(() => {
    let cancelled = false;

    const ensureSepolia = async () => {
      const provider = window.ethereum;
      if (!provider) throw new Error("MetaMask نصب نیست!");
      const chainId = await provider.request({ method: "eth_chainId" });
      if (chainId !== SEPOLIA_HEX) {
        try {
          await provider.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: SEPOLIA_HEX }],
          });
        } catch (err) {
          if (err.code === 4902 || err?.data?.originalError?.code === 4902) {
            await provider.request({
              method: "wallet_addEthereumChain",
              params: [
                {
                  chainId: SEPOLIA_HEX,
                  chainName: "Sepolia",
                  nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
                  rpcUrls: [READ_RPC],
                  blockExplorerUrls: ["https://sepolia.etherscan.io/"],
                },
              ],
            });
          } else {
            throw err;
          }
        }
      }
    };

    const load = async () => {
      try {
        setLoading(true);
        if (!Number.isInteger(productId) || productId <= 0) {
          throw new Error("شناسه محصول نامعتبر است.");
        }

        await ensureSepolia();

        const walletProvider = new ethers.providers.Web3Provider(window.ethereum);
        const addr = (CONTRACT_ADDRESS || "").trim();
        if (!isValidAddress(addr)) throw new Error("CONTRACT_ADDRESS نامعتبر است.");

        let codeHex = await walletProvider.getCode(addr);
        if (codeHex === "0x") {
          const readProvider = new ethers.providers.JsonRpcProvider(READ_RPC);
          codeHex = await readProvider.getCode(addr);
        }
        if (codeHex === "0x") throw new Error("قرارداد روی سپولیا یافت نشد.");

        const signer = walletProvider.getSigner();
        const contract = new ethers.Contract(addr, ABI, signer);

        const res = await contract.getProduct(productId);
        const name = res[0];
        const owner = res[1];
        const priceWei = res[2]?.toString();
        const price = ethers.utils.formatEther(priceWei);
        const expiryDate = Number(res[3]?.toString?.() || res[3]);
        const currentStatus = String(res[4]);
        const verified = Boolean(res[5]);

        let origin = "";
        try {
          origin = await contract.productOrigins(productId);
        } catch { }

        let storageConditions = "";
        try {
          storageConditions = await contract.getStorageConditions(productId);
        } catch {
          storageConditions = "";
        }

        try {
          const tokenURI = await contract.tokenURI(productId);
          if (tokenURI) {
            const httpURI = ipfsToHttp(tokenURI);
            if (httpURI.startsWith("data:")) {
              const jsonStr = decodeURIComponent(httpURI.split(",")[1] || "");
              const meta = JSON.parse(jsonStr);
              if (!origin) {
                const originAttr = (meta.attributes || []).find(
                  (a) => (a.trait_type || a.traitType) === "origin"
                );
                if (originAttr?.value) origin = String(originAttr.value);
              }
              if (!storageConditions) {
                const scAttr = (meta.attributes || []).find(
                  (a) => (a.trait_type || a.traitType) === "storage_conditions"
                );
                if (scAttr?.value) storageConditions = String(scAttr.value);
              }
              if (Array.isArray(meta.documents)) {
                setDocs(
                  meta.documents
                    .map((d) => ({
                      name: String(d.name || "Document"),
                      url: ipfsToHttp(String(d.uri || "")),
                    }))
                    .filter((d) => d.url)
                );
              }
            } else {
              const resp = await fetch(httpURI);
              if (resp.ok) {
                const meta = await resp.json();
                if (!origin) {
                  const originAttr = (meta.attributes || []).find(
                    (a) => (a.trait_type || a.traitType) === "origin"
                  );
                  if (originAttr?.value) origin = String(originAttr.value);
                }
                if (!storageConditions) {
                  const scAttr = (meta.attributes || []).find(
                    (a) => (a.trait_type || a.traitType) === "storage_conditions"
                  );
                  if (scAttr?.value) storageConditions = String(scAttr.value);
                }
                if (Array.isArray(meta.documents)) {
                  setDocs(
                    meta.documents
                      .map((d) => ({
                        name: String(d.name || "Document"),
                        url: ipfsToHttp(String(d.uri || "")),
                      }))
                      .filter((d) => d.url)
                  );
                }
              }
            }
          }
        } catch { }

        const averageRating = await contract.getAverageRating(productId);

        const finalProduct = {
          name,
          code: String(productId),
          origin: origin || "-",
          price,
          expiryDate,
          storageConditions: storageConditions || "-",
          currentOwner: owner,
          status: normalizeStatus(currentStatus),
          statusText: currentStatus,
          verified,
          averageRating,
        };


        let stepsData = [];
        try {
          const historyRes = await contract.getProductStatusHistory(productId);
          const statuses = historyRes[0] || [];
          const timestamps = historyRes[1] || [];
          const updatedBy = historyRes[2] || [];
          stepsData = statuses.map((s, i) => ({
            owner: updatedBy?.[i] || owner,
            timestamp: Number((timestamps?.[i] || 0).toString()),
            status: normalizeStatus(String(s)),
            label: String(s),
          }));
        } catch {
          stepsData = [];
        }

        if (!cancelled) {
          setProduct(finalProduct);
          setSteps(stepsData);
          setRatings({ average: averageRating, details: [] });
        }
      } catch (err) {
        console.error("Load product error:", err);
        if (!cancelled) {
          setProduct(null);
          setSteps([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  if (loading) {
    return (
      <Box className="product-loading">
        <CircularProgress color="info" />
        <Typography mt={2}>در حال دریافت اطلاعات محصول...</Typography>
      </Box>
    );
  }

  if (!product || !product.name) {
    return (
      <Box className="product-not-found">
        <Typography variant="h6">محصولی با این شناسه یافت نشد.</Typography>
      </Box>
    );
  }

  return (
    <Box className="product-details-root">
      <Box className="product-card">
        <Typography variant="h5" className="product-title">
          مشخصات محصول
        </Typography>

        <Box className="product-info">
          <Box className="info-row">
            <Inventory sx={{ color: "#1e3c72" }} />
            <Typography className="info-label">نام محصول:</Typography>
            <Typography className="info-value">{product.name}</Typography>
            {product.verified && (
              <Chip
                size="small"
                icon={<Verified style={{ color: "#10b981" }} />}
                label="تأیید شده"
                sx={{ ml: 1, direction: "rtl" }}
                color="success"
                variant="outlined"
              />
            )}
          </Box>

          <Box className="info-row">
            <Tag sx={{ color: "#1e3c72" }} />
            <Typography className="info-label">شناسه محصول:</Typography>
            <Typography className="info-value">{product.code}</Typography>
          </Box>

          <Box className="info-row">
            <Public sx={{ color: "#1e3c72" }} />
            <Typography className="info-label">مبدأ محصول:</Typography>
            <Typography className="info-value">{product.origin}</Typography>
          </Box>

          <Box className="info-row">
            <Event sx={{ color: "#1e3c72" }} />
            <Typography className="info-label">تاریخ انقضا:</Typography>
            <Typography className="info-value">
              {product.expiryDate ? formatDateOnly(product.expiryDate) : "—"}
            </Typography>
          </Box>

          <Box className="info-row">
            <Person sx={{ color: "#1e3c72" }} />
            <Typography className="info-label">مالک فعلی:</Typography>
            <Typography className="info-value">{shortenAddress(product.currentOwner)}</Typography>
          </Box>

          <Box className="info-row">
            <MonetizationOn sx={{ color: "#1e3c72" }} />
            <Typography className="info-label">قیمت (اتر):</Typography>
            <Typography className="info-value">{product.price} ETH</Typography>
          </Box>

          <Box className="info-row">
            <AcUnit sx={{ color: "#1e3c72" }} />
            <Typography className="info-label">شرایط نگهداری/حمل:</Typography>
            <Typography className="info-value">{product.storageConditions}</Typography>
          </Box>

          {docs.length > 0 && (
            <Box className="info-row">
              <Description sx={{ color: "#1e3c72" }} />
              <Typography className="info-label">مدارک محصول:</Typography>
              <Typography className="info-value" sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                {docs.map((d, i) => (
                  <a
                    key={i}
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ textDecoration: "underline" }}
                  >
                    {d.name}
                  </a>
                ))}
              </Typography>
            </Box>
          )}

          <Box className="info-row">
            {product.status === 0 && <Inventory sx={{ color: "#f59e0b" }} />}
            {product.status === 1 && <Tag sx={{ color: "#f97316" }} />}
            {product.status === 2 && <LocalShipping sx={{ color: "#3b82f6" }} />}
            {product.status === 3 && <LocalShipping sx={{ color: "#06b6d4" }} />}
            {product.status === 4 && <Store sx={{ color: "#10b981" }} />}
            {product.status === 5 && <CheckCircle sx={{ color: "#8b5cf6" }} />}
            {product.status === 6 && <Warning sx={{ color: "#ef4444" }} />}
            {product.status === 7 && <Event sx={{ color: "#9ca3af" }} />}

            <Typography className="info-label">وضعیت نهایی:</Typography>
            <Typography className="info-value" style={{ color: getStatusColor(product.status) }}>
              {getStatusLabel(product.status)}
            </Typography>
          </Box>

        </Box>

        <Box className="divider" />

        <Box className="info-row">
          <MonetizationOn sx={{ color: "#1e3c72" }} />
          <Typography className="info-label">امتیاز محصول:</Typography>
          <Typography className="info-value">
            {product.averageRating === 0 ? "بدون امتیاز" : `${product.averageRating} از 5`}
          </Typography>
        </Box>

        <Typography variant="h6" className="steps-title">
          مسیر زنجیره تأمین
        </Typography>

        <Box className="product-steps">
          {steps.length === 0 ? (
            <Typography variant="body2">هنوز سابقه‌ای ثبت نشده است.</Typography>
          ) : (
            steps.map((step, idx) => (
              <Box key={idx} className="step-box">
                <Typography variant="subtitle2">مرحله {idx + 1}</Typography>
                <Typography>مالک/به‌روزرسان: {shortenAddress(step.owner)}</Typography>
                <Typography>تاریخ: {formatDateOnly(step.timestamp)}</Typography>
                <Typography style={{ color: getStatusColor(step.status) }}>
                  وضعیت: {getStatusLabel(step.status)}
                </Typography>
                <Typography sx={{ mt: 0.5, color: "#475569" }}>({step.label})</Typography>
              </Box>
            ))
          )}
        </Box>
        {/* بخش نظرات کاربران */}
        <Typography variant="h6" className="steps-title" sx={{ mt: 4, mb: 2 }}>
          نظرات کاربران
        </Typography>

        {loadingFeedbacks ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress size={24} />
          </Box>
        ) : feedbacks.length === 0 ? (
          <Typography variant="body2" sx={{ textAlign: 'center', color: '#94a3b8', py: 3 }}>
            هیچ نظری برای این محصول ثبت نشده است.
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {feedbacks.map((feedback, index) => (
              <Box
                key={index}
                sx={{
                  backgroundColor: '#f8fafc',
                  borderRadius: '12px',
                  padding: '16px',
                  border: '1px solid #e2e8f0',
                  transition: 'transform 0.2s',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Person sx={{ fontSize: 20, color: '#64748b' }} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#1e3c72' }}>
                      {shortenAddress(feedback.user)}
                    </Typography>
                  </Box>
                </Box>

                <Typography variant="body2" sx={{ color: '#334155', lineHeight: 1.6, textAlign: 'right' }}>
                  {feedback.comment}
                </Typography>
              </Box>
            ))}
          </Box>
        )}

      </Box>
    </Box>
  );
};

export default ProductDetails; 