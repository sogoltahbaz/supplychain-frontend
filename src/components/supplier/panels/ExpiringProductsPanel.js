import React, { useEffect, useState } from "react";
import {
    Box,
    Typography,
    Paper,
    CircularProgress,
    Chip,
    Divider,
    Button,
} from "@mui/material";
import { ethers } from "ethers";
import SupplyChainABI from "../../../contracts/SupplyChainABI.json";
import { CONTRACT_ADDRESS } from "../../../constants/constants";

const ABI = SupplyChainABI.abi;

const isValidAddress = (a) => /^0x[a-fA-F0-9]{40}$/.test((a || "").trim());

const getTimeColor = (daysLeft) => {
    if (daysLeft <= 7) return "error";
    if (daysLeft <= 14) return "warning";
    return "info";
};

export default function ExpiringProductsPanel({ currentUser, showSnack }) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingDelete, setLoadingDelete] = useState(false);

    const getContract = async () => {
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        await provider.send("eth_requestAccounts", []);
        const addr = (CONTRACT_ADDRESS || "").trim();
        if (!isValidAddress(addr)) throw new Error("CONTRACT_ADDRESS نامعتبر است.");
        const signer = provider.getSigner();
        return new ethers.Contract(addr, ABI, signer);
    };

    const loadProducts = async () => {
        try {
            setLoading(true);
            const contract = await getContract();
            const ids = await contract.getProductsByOwner(currentUser);
            const now = Math.floor(Date.now() / 1000);
            const within = 30 * 24 * 60 * 60;
            const nearExpiry = [];

            for (let i = 0; i < ids.length; i++) {
                const pid = ids[i].toNumber();
                const p = await contract.getProduct(pid);
                const expiry = p[3].toNumber();
                if (expiry !== 0 && expiry > now && expiry <= now + within) {
                    const daysLeft = Math.ceil((expiry - now) / (24 * 3600));
                    nearExpiry.push({
                        id: pid,
                        name: p[0],
                        owner: p[1],
                        price: ethers.utils.formatEther(p[2]),
                        expiryDate: new Date(expiry * 1000).toLocaleDateString("fa-IR"),
                        daysLeft,
                        status: p[4],
                    });
                }
            }

            nearExpiry.sort((a, b) => a.daysLeft - b.daysLeft);
            setProducts(nearExpiry);
        } catch (err) {
            console.error(err);
            showSnack?.("خطا در دریافت محصولات در حال انقضا", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteProduct = async (productId) => {
        try {
            setLoadingDelete(true);
            const contract = await getContract();
            const tx = await contract.deleteProduct(productId);
            await tx.wait(); 
            
            showSnack?.("محصول با موفقیت حذف شد", "success");
            setProducts((prevProducts) => prevProducts.filter((product) => product.id !== productId));
        } catch (error) {
            console.error(error);
            showSnack?.("خطا در حذف محصول", "error");
        } finally {
            setLoadingDelete(false);
        }
    };

    useEffect(() => {
        if (currentUser) loadProducts();
    }, [currentUser]);

    return (
        <Box sx={{ p: 3 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: "#fff" }}>
                    محصولات نزدیک به تاریخ انقضا
                </Typography>
                <Chip label="انقضا نزدیک" color="secondary" sx={{ fontWeight: 600 }} />
            </Box>

            {loading ? (
                <CircularProgress sx={{ color: "#fff", display: 'block', mx: 'auto' }} />
            ) : products.length === 0 ? (
                <Typography sx={{ color: "#ccc", textAlign: "center" }}>
                    هیچ محصولی با تاریخ انقضای نزدیک یافت نشد
                </Typography>
            ) : (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    {products.map((p) => (
                        <Paper
                            key={p.id}
                            sx={{
                                p: 3,
                                borderRadius: 2,
                                background: "linear-gradient(145deg, #132235, #182c44)",
                                border: "1px solid rgba(255,255,255,0.08)",
                                boxShadow: "0 6px 18px rgba(0,0,0,0.25)"
                            }}
                        >
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                                <Typography sx={{ color: "#fff", fontWeight: 700 }}>
                                    {p.name}
                                </Typography>
                                <Chip
                                    label={`تا ${p.daysLeft} روز`}
                                    color={getTimeColor(p.daysLeft)}
                                    size="small"
                                    sx={{ fontWeight: 600 }}
                                />
                            </Box>

                            <Divider sx={{ mb: 1.25, borderColor: "rgba(255,255,255,0.08)" }} />

                            <Box sx={{ display: "grid", gap: 1 }}>
                                <Typography sx={{ color: "#90caf9", fontSize: 14 }}>
                                    قیمت: {p.price} 
                                </Typography>
                                <Typography sx={{ color: "#e2e8f0", fontSize: 13 }}>
                                    تاریخ انقضا: {p.expiryDate}
                                </Typography>
                            </Box>

                            <Box sx={{ mt: 2, display: "flex", justifyContent: "flex-end" }}>
                                <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    onClick={() => handleDeleteProduct(p.id)}
                                    sx={{
                                        borderRadius: "20px",
                                        borderColor: "#f44336",
                                        color: "#f44336",
                                        px: 3,
                                        "&:hover": {
                                            borderColor: "#d32f2f",
                                            backgroundColor: "rgba(244, 67, 54, 0.08)",
                                        },
                                    }}
                                    disabled={loadingDelete}
                                >
                                    {loadingDelete ? (
                                        <CircularProgress size={20} sx={{ color: "#f44336" }} />
                                    ) : (
                                        "حذف محصول منقضی شده"
                                    )}
                                </Button>
                            </Box>
                        </Paper>
                    ))}
                </Box>
            )}
        </Box>
    );
}