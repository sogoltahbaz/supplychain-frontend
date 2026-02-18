import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Rating,
  TextField,
  Button,
  Alert,
} from "@mui/material";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS , SEPOLIA_HEX , READ_RPC} from "../../../constants/constants";
import SupplyChainABI from "../../../contracts/SupplyChainABI.json";

const ABI = SupplyChainABI.abi;

const formatPrice = (price) => {
  return new Intl.NumberFormat("fa-IR", {
    style: "currency",
    currency: "IRR",
    maximumFractionDigits: 0,
  }).format(price);
};

export default function MyFeedbackPanel({ currentUser, showSnack }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbacks, setFeedbacks] = useState({});
  const [myAddress, setMyAddress] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingProductId, setLoadingProductId] = useState(null);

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
        if (err.code === 4902) {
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
        }
      }
    }
  };

  const getContract = async () => {
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    const signer = provider.getSigner();
    await provider.send("eth_requestAccounts", []);
    await ensureSepolia();
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
    const addr = await signer.getAddress();
    setMyAddress(addr);
    return contract;
  };

const loadDelivered = async () => {
  if (!currentUser) return;
  try {
    setLoading(true);
    const contract = await getContract();
    const [ids, names, owners, prices, expiryDates] = await contract.getAllProducts();
    const deliveredProducts = [];
    const feedbackedProducts = JSON.parse(localStorage.getItem("feedbackedProducts")) || [];

for (let i = 0; i < ids.length; i++) {
  const id = ids[i].toNumber();
  const owner = owners[i];
  const status = await contract.getProductStatus(id);

  if (
    status === "DeliveredToCustomer" &&
    owner.toLowerCase() === currentUser.toLowerCase()
  ) {
    deliveredProducts.push({
      id,
      name: names[i],
      owner,
      price: ethers.utils.formatEther(prices[i]),
      expiryDate: Number(expiryDates[i])
    });
  }
}


    setRows(deliveredProducts);
  } catch (e) {
    console.error(e);
    showSnack?.("خطا در دریافت محصولات تحویل‌شده", "error");
  } finally {
    setLoading(false);
  }
};


  useEffect(() => {
    loadDelivered();
  }, [currentUser]);

  const handleChange = (id, field, value) => {
    setFeedbacks((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const handleSubmit = async (id) => {
    const fb = feedbacks[id];
    if (!fb?.stars) return showSnack("لطفاً امتیاز را انتخاب کنید", "error");

    const commentHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes(fb.comment || ""));
    setIsSubmitting(true);
    setLoadingProductId(id);

    let transactionSuccess = false;
    let serverSuccess = false;

    try {
      const contract = await getContract();
      const tx = await contract.rateProduct(id, fb.stars, commentHash);
      await tx.wait();
      transactionSuccess = true;

      const feedbackedProducts = JSON.parse(localStorage.getItem("feedbackedProducts")) || [];
      localStorage.setItem("feedbackedProducts", JSON.stringify([...feedbackedProducts, id]));

      setRows((prev) => prev.filter((p) => p.id !== id));

      setFeedbacks((prev) => {
        const newFeedbacks = { ...prev };
        delete newFeedbacks[id];
        return newFeedbacks;
      });

      const response = await fetch("/api/feedbacks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: id,
          userId: currentUser,
          comment: fb.comment,
        }),
      });

      const result = await response.json();
      if (result.message === "نظر با موفقیت ثبت شد") {
        serverSuccess = true;
      }
    } catch {
    } finally {
      setIsSubmitting(false);
      setLoadingProductId(null);

      if (transactionSuccess && serverSuccess) {
      } else {
      }
    }
  };


  return (
    <Box sx={{ p: 3 }}>
      <Card
        elevation={3}
        sx={{
          borderRadius: 3,
          background: "linear-gradient(135deg, #1e293b 0%, #2d3a48 100%)",
          border: "1px solid rgba(255, 255, 255, 0.2)",
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              pb: 2,
              borderBottom: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: "#ffffff" }}>
                امتیازدهی به محصولات
              </Typography>
              <Typography variant="body2" sx={{ color: "#b0bec5" }}>
                ارسال نظر و امتیاز برای محصولات تحویل شده
              </Typography>
            </Box>
          </Box>

          <Divider sx={{ mb: 3, opacity: 0.4 }} />

          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress sx={{ color: "#90caf9" }} />
            </Box>
          ) : rows.length === 0 ? (
            <Alert
              severity="info"
              sx={{
                borderRadius: 2,
                background: "rgba(30, 41, 59, 0.7)",
                color: "#e2e8f0",
              }}
            >
              {currentUser
                ? "هیچ محصول تحویل شده‌ای برای امتیازدهی وجود ندارد"
                : "برای مشاهده محصولات، ابتدا وارد کیف پول شوید"}
            </Alert>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {rows.map((p) => (
                <Card
                  key={p.id}
                  sx={{
                    borderRadius: 2,
                    background: "rgba(30, 41, 59, 0.7)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    transition: "all 0.3s ease",
                    "&:hover": {
                      transform: "translateY(-2px)",
                      boxShadow: "0 8px 20px rgba(0,0,0,0.3)",
                    },
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        mb: 2,
                        flexWrap: "wrap",
                        gap: 2,
                      }}
                    >
                      <Box sx={{ flex: 1, minWidth: 200 }}>
                        <Typography sx={{ color: "#fff", fontWeight: 700, fontSize: "1.1rem", mb: 0.5 }}>
                          {p.name || "محصول بدون نام"}
                        </Typography>
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, mt: 1 }}>
                          <Typography variant="body2" sx={{ color: "#b0bec5" }}>
                            <span style={{ color: "#90caf9", fontWeight: 600 }}>شناسه محصول:</span> {p.id}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>

                    <Divider sx={{ mb: 2, borderColor: "rgba(255,255,255,0.1)" }} />

                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <Box>
                        <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: "#e2e8f0" }}>
                          امتیاز شما
                        </Typography>
                        <Rating
                          value={feedbacks[p.id]?.stars || 0}
                          onChange={(e, val) => handleChange(p.id, "stars", val)}
                          sx={{
                            flexDirection: "row-reverse",
                            color: "#ffb400",
                            "& .MuiRating-iconFilled": { color: "#ffb400" },
                            "& .MuiRating-iconHover": { color: "#ffd84d" },
                          }}
                        />
                      </Box>

                      <Box>
                        <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: "#e2e8f0" }}>
                          نظر شما (اختیاری)
                        </Typography>
                        <TextField
                          multiline
                          rows={2}
                          placeholder="تجربه خود از این محصول را به اشتراک بگذارید..."
                          value={feedbacks[p.id]?.comment || ""}
                          onChange={(e) => handleChange(p.id, "comment", e.target.value)}
                          sx={{
                            width: "100%",
                            "& .MuiOutlinedInput-root": {
                              borderRadius: 2,
                              backgroundColor: "rgba(15, 23, 42, 0.8)",
                              color: "#fff",
                              "& fieldset": { borderColor: "rgba(255,255,255,0.1)" },
                              "&:hover fieldset": { borderColor: "rgba(255,255,255,0.2)" },
                            },
                          }}
                        />
                      </Box>

                      <Button
                        variant="contained"
                        size="medium"
                        onClick={() => handleSubmit(p.id)}
                        disabled={isSubmitting || !feedbacks[p.id]?.stars}
                        sx={{
                          borderRadius: 2,
                          fontWeight: 700,
                          textTransform: "none",
                          px: 3,
                          py: 1,
                          background: "linear-gradient(45deg, #ff9800, #f44336)",
                          "&:hover": {
                            background: "linear-gradient(45deg, #ffa733, #ff5555)",
                            transform: "translateY(-1px)",
                            boxShadow: "0 4px 12px rgba(244, 67, 54, 0.3)",
                          },
                          transition: "all 0.2s ease",
                          alignSelf: "flex-start",
                        }}
                      >
                        {loadingProductId === p.id ? (
                          <CircularProgress size={24} sx={{ color: "#fff" }} />
                        ) : (
                          "ثبت نظر و امتیاز"
                        )}
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
