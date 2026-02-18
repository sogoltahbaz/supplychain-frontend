import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Box, Typography, Card, CardContent, Button, CircularProgress, Snackbar, Alert, Divider, Paper } from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS , SEPOLIA_HEX} from "../../constants/constants";
import SupplyChainABI from "../../contracts/SupplyChainABI.json";
import '../../assets/styles/MyProducts.css';

import SearchAndFilterBar from "./SearchAndFilterBar";
import ProductCard from "./ProductCard";
import TransferDialog from "./TransferDialog";
import StatusDialog from "./StatusDialog";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:4000";
const ABI = SupplyChainABI.abi;
const READ_RPC = "https://rpc.ankr.com/eth_sepolia";
const isValidAddress = (addr) => /^0x[a-fA-F0-9]{40}$/.test((addr || "").trim());

const ROLE_HASH = {
  ADMIN: ethers.utils.id("ADMIN"),
  SUPPLIER: ethers.utils.id("SUPPLIER"),
  CUSTOMER: ethers.utils.id("CUSTOMER"),
};

export default function MyProducts() {
  const navigate = useNavigate();
  const { productId: deeplinkId } = useParams();
  const deeplinkProductId = useMemo(() => (deeplinkId ? Number(deeplinkId) : null), [deeplinkId]);

  const [loading, setLoading] = useState(true);
  const [allProducts, setAllProducts] = useState([]);
  const [myProducts, setMyProducts] = useState([]);
  const [filter, setFilter] = useState("my");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchType, setSearchType] = useState("name");
  const [showFilters, setShowFilters] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  const [transferOpen, setTransferOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [transferTarget, setTransferTarget] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [recipient, setRecipient] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [txLoading, setTxLoading] = useState(false);

  const [myAddress, setMyAddress] = useState(null);
  const [myRole, setMyRole] = useState(null);
  const [dialogMode, setDialogMode] = useState("transfer");
  const [recipientDisabled, setRecipientDisabled] = useState(false);

  const [loadingDelete, setLoadingDelete] = useState(null);

  const [contract, setContract] = useState(null);

  const STATUS_OPTIONS = [
    { value: "Created", label: "Created" },
    { value: "Packed", label: "Packed" },
    { value: "ReceivedBySupplier", label: "ReceivedBySupplier" },
    { value: "ShippedToSupplier", label: "ShippedToSupplier" },
    { value: "ShippedToCustomer", label: "ShippedToCustomer" },
    { value: "DeliveredToCustomer", label: "DeliveredToCustomer" },
    { value: "Returned", label: "Returned" },
    { value: "Expired", label: "Expired" }
  ];
  const showSnack = (message, severity = "success") =>
    setSnackbar({ open: true, message, severity });

  const [walletConnected, setWalletConnected] = useState(false);

  const ensureSepolia = async () => {
    const provider = window.ethereum;
    if (!provider) throw new Error("MetaMask نصب نیست!");

    if (walletConnected) return;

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

    await provider.send("eth_requestAccounts", []);
    setWalletConnected(true);
  };

  const getContract = async () => {
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    await ensureSepolia();
    await provider.send("eth_requestAccounts", []);

    const addr = (CONTRACT_ADDRESS || "").trim();
    if (!isValidAddress(addr)) throw new Error("CONTRACT_ADDRESS نامعتبر است.");

    const signer = provider.getSigner();
    const me = await signer.getAddress();
    if (!myAddress || myAddress.toLowerCase() !== me.toLowerCase()) {
      setMyAddress(me);
    }

    const c = new ethers.Contract(addr, ABI, signer);
    setContract(c);

    try {
      const roleBytes32 = await c.getUserRole(me);
      let role = null;
      if (roleBytes32 === ROLE_HASH.ADMIN) role = "ADMIN";
      else if (roleBytes32 === ROLE_HASH.SUPPLIER) role = "SUPPLIER";
      else if (roleBytes32 === ROLE_HASH.CUSTOMER) role = "CUSTOMER";
      setMyRole(role);
    } catch (e) {
      console.warn("خطا در دریافت نقش کاربر:", e);
    }

    return { contract: c, signer };
  };

  const sendProductRequest = async (productId) => {
    try {
      if (!myAddress) {
        showSnack("ابتدا کیف پول خود را متصل کنید.", "error");
        return;
      }

      const res = await fetch(`${API_BASE}/api/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletAddress: myAddress,
          requestType: "product_request",
          message: `درخواست خرید محصول #${productId}`,
          productId
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "خطا در ارسال درخواست");

      showSnack(`درخواست شما برای محصول #${productId} با موفقیت ثبت شد ✅`);
    } catch (e) {
      console.error(e);
      showSnack("خطا در ارسال درخواست محصول ❌", "error");
    }
  };

  const loadAllProducts = useCallback(async () => {
    try {
      const { contract, signer } = await getContract();
      const me = (await signer.getAddress()).toLowerCase();

      const result = await contract.getAllProducts();
      const [ids, names, owners, previousOwners, originalOwners, prices, expiryDates, returnedToOriginals] = result;

      const productsData = await Promise.all(ids.map(async (id, index) => {
        const pId = id.toString();
        const currentOwner = (owners[index] || "").toString();
        const prevOwner = (previousOwners[index] || "").toString();
        const originOwner = (originalOwners[index] || "").toString();
        const isOriginalSupplier = originOwner.toLowerCase() === me;
        const returnedAddr = (returnedToOriginals[index] || "").toString();

        console.log(
          `Product ID: ${pId} | ` +
          `Owner: ${currentOwner} | ` +
          `Returned To Original Supplier: ${returnedAddr === ethers.constants.AddressZero ? "No" : returnedAddr} | ` +
          `Am I Origin? ${isOriginalSupplier}`
        );

        const status = await contract.getProductStatus(id);

        return {
          id: Number(pId),
          name: names[index],
          owner: currentOwner,
          originalOwner: originOwner,
          isOriginalSupplier: isOriginalSupplier,
          status: status,
          price: ethers.utils.formatEther(prices[index]),
          expiry: expiryDates[index].toString(),
          previousOwner: prevOwner,
          returnedToOriginalAddr: returnedAddr
        };
      }));

      setAllProducts(productsData);
    } catch (e) {
      console.error(e);
    }
  }, [myAddress]);

  const loadMyProducts = useCallback(async () => {
    try {
      const { contract, signer } = await getContract();
      const me = await signer.getAddress();
      const ids = await contract.getProductsByOwner(me);

      if (!ids.length) {
        setMyProducts([]);
        return;
      }

      const details = await Promise.all(
        ids.map(async (bn) => {
          const id = Number(bn.toString());
          const [name, owner, price, expiryDate, currentStatus] = await contract.getProduct(id);
          const status = await contract.getProductStatus(id);

          console.log(`وضعیت محصول #${id}: ${status}`);

          return { id, name, status, owner };
        })
      );

      details.sort((a, b) => b.id - a.id);
      setMyProducts(details);
    } catch (e) {
      console.error("خطا در بارگذاری محصولات من:", e);
      setMyProducts([]);
    }
  }, []);


  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      await Promise.all([loadAllProducts(), loadMyProducts()]);
    } catch (e) {
      console.error(e);
      showSnack("خطا در بارگذاری محصولات.", "error");
    } finally {
      setLoading(false);
    }
  }, [loadAllProducts, loadMyProducts]);

  useEffect(() => {
    loadData();
    if (window.ethereum) {
      const h = () => loadData();
      window.ethereum.on?.("accountsChanged", h);
      window.ethereum.on?.("chainChanged", h);
      return () => {
        window.ethereum.removeListener?.("accountsChanged", h);
        window.ethereum.removeListener?.("chainChanged", h);
      };
    }
  }, [loadData]);

  useEffect(() => {
    if (deeplinkProductId && myProducts.length) {
      const target = myProducts.find((p) => p.id === deeplinkProductId);
      if (target) {
        setDialogMode("transfer");
        setRecipientDisabled(false);
        setTransferTarget(target);
        setRecipient("");
        setTransferOpen(true);
      } else {
        showSnack("این توکن 1در لیست شما نیست.", "error");
      }
    }
  }, [deeplinkProductId, myProducts]);

  const filteredProducts = useMemo(() => {
    const baseProducts = filter === "my"
      ? myProducts.map(mp => {
        const full = allProducts.find(ap => ap.id === mp.id);
        return full ? { ...mp, ...full } : mp;
      })
      : allProducts;

    if (!searchTerm.trim()) return baseProducts;

    return baseProducts.filter(product => {
      if (searchType === "id") {
        return product.id.toString().includes(searchTerm);
      } else {
        return (product.name || "").toLowerCase().includes(searchTerm.toLowerCase());
      }
    });
  }, [filter, myProducts, allProducts, searchTerm, searchType]);


  const isMine = (p) => {
    if (!myAddress) return false;
    if (filter === "all") return p.owner && p.owner.toLowerCase() === myAddress.toLowerCase();
    return true;
  };
  const handleDelete = async (productId) => {
    try {
      setLoadingDelete(productId);
      const { contract, signer } = await getContract();
      const current = (await signer.getAddress()).toLowerCase();
      const product = allProducts.find((p) => p.id === productId);
      if (!product) {
        showSnack("محصول پیدا نشد.", "error");
        setLoadingDelete(null);
        return;
      }
      const owner = product.owner.toLowerCase();
      console.log("Owner Address:", owner);
      console.log("Current Address:", current);
      if (owner !== current) {
        showSnack("شما مالک این محصول نیستید.", "error");
        setLoadingDelete(null);
        return;
      }

      const tx = await contract.deleteProduct(productId, { gasLimit: 300000 });
      await tx.wait();

      showSnack(`محصول #${productId} حذف شد ✅`);
      await loadData();
    } catch (e) {
      console.error(e);
      const msg = (e?.error?.message || e?.reason || e?.message || "").toString().toLowerCase();
      if (msg.includes("user rejected")) showSnack("تراکنش رد شد.", "error");
      else if (msg.includes("not owner")) showSnack("شما مالک این محصول نیستید.", "error");
      else showSnack("خطا در حذف محصول ❌", "error");
    } finally {
      setLoadingDelete(null);
    }
  };

  return (
    <Box className="my-products-root">
      <Box className="my-products-container" dir="rtl">
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Typography variant="h4" className="product-title1" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
            محصولات
          </Typography>
          <Button variant="outlined" className="refresh-btn" onClick={loadData} sx={{ borderRadius: '12px', padding: '10px 20px', fontWeight: '600' }}>
            بروزرسانی
          </Button>
        </Box>

        <SearchAndFilterBar
          searchTerm={searchTerm} setSearchTerm={setSearchTerm}
          searchType={searchType} setSearchType={setSearchType}
          showFilters={showFilters} setShowFilters={setShowFilters}
          filter={filter} setFilter={setFilter}
        />

        {loading ? (
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", py: 8 }}>
            <CircularProgress className="loading-spinner" />
            <Typography sx={{ mt: 2 }}>در حال بارگذاری...</Typography>
          </Box>
        ) : filteredProducts.length === 0 ? (
          <Card className="empty-state-card" elevation={1}>
            <Typography variant="h6" sx={{ color: 'white' }}>
              {searchTerm ? "محصولی یافت نشد." : filter === "my" ? "هنوز محصولی ندارید." : "هیچ محصولی وجود ندارد."}
            </Typography>
            <Divider sx={{ my: 1, borderColor: 'white' }} />
            {filter === "my" && myRole !== "CUSTOMER" && (
              <Button
                variant="contained"
                className="create-product-btn"
                onClick={() => navigate("/createproduct")}
                sx={{
                  borderRadius: '16px',
                  padding: '12px 24px',
                  fontWeight: '600',
                  backgroundColor: '#3f51b5',
                  color: 'white',
                  '&:hover': {
                    backgroundColor: '#303f9f',
                  },
                  boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.2)',
                }}
              >
                ثبت محصول جدید
              </Button>
            )}

          </Card>
        ) : (
          filteredProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              myAddress={myAddress}
              myRole={myRole}
              filter={filter}
              isMine={isMine(p)}
              loadingDelete={loadingDelete}
              onRequest={() => sendProductRequest(p.id)}
              onDetails={() => navigate(`/product/${p.id}`)}
              isOriginalSupplier={p.isOriginalSupplier}
              onTransfer={() => {
                const currentStatus = p.status;

                if (!["ShippedToSupplier", "ShippedToCustomer"].includes(currentStatus)) {
                  showSnack("برای انتقال محصول، وضعیت باید 'ارسال به تأمین‌کننده' یا 'ارسال به مشتری' باشد.", "error");
                  return;
                }


                setDialogMode("transfer");
                setRecipientDisabled(false);
                setTransferTarget(p);
                setRecipient("");
                setTransferOpen(true);
              }}
              onReturn={async () => {
                try {
                  const currentStatus = p.status;

                  if (myRole === "SUPPLIER") {
                    if (currentStatus !== "ReceivedBySupplier") {
                      showSnack("برای ارجاع محصول، وضعیت باید 'دریافت شده توسط تامین‌کننده' باشد.", "error");
                      return;
                    }
                  }
                  else if (myRole === "CUSTOMER") {
                    if (currentStatus !== "DeliveredToCustomer") {
                      showSnack("برای ارجاع محصول، وضعیت باید 'تحویل داده شده به مشتری' باشد.", "error");
                      return;
                    }
                  }

                  const { contract } = await getContract();
                  const currentOwner = await contract.getProductOwner(p.id);
                  console.log(currentOwner);
                  if (currentOwner.toLowerCase() !== myAddress.toLowerCase()) {
                    showSnack("شما مالک این محصول نیستید.", "error");
                    return;
                  }

                  const tx = await contract.returnProduct(p.id, { gasLimit: 300000 });
                  await tx.wait();

                  const updatedStatus = await contract.getProductStatus(p.id);
                  showSnack(`ارجاع با موفقیت انجام شد. وضعیت جدید: ${updatedStatus}`);

                  await loadData();

                } catch (e) {
                  console.error(e);
                  const msg = (e?.error?.message || e?.reason || e?.message || "").toString().toLowerCase();
                  if (msg.includes("user rejected")) showSnack("تراکنش رد شد.", "error");
                  else if (msg.includes("not owner")) showSnack("شما مالک این محصول نیستید.", "error");
                  else showSnack("ارجاع با خطا مواجه شد.", "error");
                }
              }}

              onChangeStatus={async () => {
                let status = p.status;
                if (!status) {
                  const mine = myProducts.find(x => x.id === p.id);
                  status = mine?.status;
                  if (!status) {
                    try {
                      const { contract } = await getContract();
                      status = await contract.getProductStatus(p.id);
                    } catch { }
                  }
                }
                console.log("Sending statusTarget to dialog:", p);
                setStatusTarget({ ...p, isOriginalSupplier: p.isOriginalSupplier });
                setNewStatus(p.status || "");
                setStatusOpen(true);

              }}

              onDelete={() => {
                handleDelete(p.id)
                setDeleteTarget(p);
                setLoadingDelete(true);
              }}
            />
          ))
        )}
        <TransferDialog
          open={transferOpen}
          onClose={() => {
            setTransferOpen(false);
            setTransferTarget(null);
            setRecipient("");
            if (deeplinkProductId) navigate("/my-products", { replace: true });
          }}
          recipient={recipient}
          setRecipient={setRecipient}
          recipientDisabled={recipientDisabled}
          dialogMode={dialogMode}
          txLoading={txLoading}
          transferTarget={transferTarget}
          contract={contract}
          previousOwner={transferTarget?.previousOwner}
          doTransfer={async (toAddr, finalCustomerAddr) => {
            if (!contract || !transferTarget) return;

            try {
              setTxLoading(true);

              const signer = contract.signer;
              const current = (await signer.getAddress()).toLowerCase();
              const owner = (transferTarget?.owner || "").toLowerCase();

              if (owner !== current) {
                showSnack("شما مالک این توکن نیستید.", "error");
                return;
              }

              if (!isValidAddress(toAddr)) {
                showSnack("آدرس مقصد معتبر نیست.", "error");
                return;
              }
              if (toAddr.toLowerCase() === current) {
                showSnack("نمی‌توانید به آدرس خودتان انتقال دهید.", "error");
                return;
              }

              const tx = await contract.transferProduct(
                transferTarget.id,
                toAddr,
                finalCustomerAddr,
                { gasLimit: 500000 }
              );
              await tx.wait();

              showSnack(dialogMode === "return" ? "ارجاع با موفقیت انجام شد." : "انتقال با موفقیت انجام شد.");
              await loadData();
              setTransferOpen(false);
            } catch (e) {
              console.error(e);
              const msg = (e?.error?.message || e?.reason || e?.message || "").toString().toLowerCase();
              if (msg.includes("user rejected")) showSnack("تراکنش رد شد.", "error");
              else if (msg.includes("final customer must be specified")) showSnack("برای انتقال به تأمین‌کننده باید آدرس مشتری نهایی را وارد کنید.", "error");
              else showSnack("انتقال/ارجاع با خطا مواجه شد.", "error");
            } finally {
              setTxLoading(false);
            }
          }}
        />

        <StatusDialog
          open={statusOpen}
          onClose={() => {
            setStatusOpen(false);
            setStatusTarget(null);
            setNewStatus("");
          }}
          newStatus={newStatus}
          setNewStatus={setNewStatus}
          STATUS_OPTIONS={STATUS_OPTIONS}
          myAddress={myAddress}
          currentStatus={statusTarget?.status}
          txLoading={txLoading}
          myRole={myRole}
          isOriginalSupplier={statusTarget?.isOriginalSupplier}
          returnedToOriginalAddr={statusTarget?.returnedToOriginalAddr}
          doChangeStatus={async () => {
            console.log("statusTarget in parent:", statusTarget);

            if (!newStatus) {
              showSnack("لطفاً وضعیت جدید را انتخاب کنید.", "error");
              return;
            }
            if (!statusTarget) return;

            try {
              setTxLoading(true);
              const { contract, signer } = await getContract();
              const owner = statusTarget?.owner.toLowerCase();
              const current = (await signer.getAddress()).toLowerCase();

              if (owner !== current) {
                showSnack("شما مالک این توکن نیستید.", "error");
                return;
              }

              const currentStatus = await contract.getProductStatus(statusTarget.id);

              if (currentStatus === "ShippedToSupplier" && myRole === "SUPPLIER" && newStatus === "ShippedToSupplier") {
                showSnack("تغییر وضعیت انتخاب شده مجاز نیست.", "error");
                return;
              }

              if (currentStatus === newStatus) {
                showSnack("این محصول هم‌اکنون در همین وضعیت است.", "warning");
                return;
              }


              const validTransitions = {
                Created: ["Packed", "Expired"],
                Packed: ["ShippedToSupplier", "ShippedToCustomer", "Expired"],
                ShippedToSupplier: ["ReceivedBySupplier", "Expired"],
                ShippedToCustomer: ["DeliveredToCustomer", "Expired"],
                ReceivedBySupplier: ["Created", "ShippedToSupplier", "ShippedToCustomer", "Returned", "Expired"],
                DeliveredToCustomer: ["Returned"],
                Returned: ["ReceivedBySupplier"],
                Expired: []
              };
              const allowed = validTransitions[currentStatus] || [];
              if (!allowed.includes(newStatus)) {
                showSnack("تغییر وضعیت انتخاب‌شده مجاز نیست.", "error");
                return;
              }

              const tx = await contract.updateProductStatus(statusTarget.id, newStatus, { gasLimit: 300000 });
              await tx.wait();
              showSnack("وضعیت با موفقیت تغییر کرد.");
              await loadData();
              setStatusOpen(false);
            } catch (e) {
              console.error(e);
              const msg = (e?.error?.message || e?.reason || e?.message || "").toString().toLowerCase();
              if (msg.includes("user rejected")) showSnack("تراکنش رد شد.", "error");
              else if (msg.includes("invalid transition") || msg.includes("unknown status")) showSnack("تغییر وضعیت نامعتبر است.", "error");
              else showSnack("تغییر وضعیت با خطا مواجه شد.", "error");
            } finally {
              setTxLoading(false);
            }
          }}
        />


        <Snackbar
          open={snackbar.open}
          autoHideDuration={5000}
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          anchorOrigin={{ vertical: "top", horizontal: "center" }}
        >
          <Alert severity={snackbar.severity} variant="filled" sx={{ width: "100%", alignItems: "center", borderRadius: '12px' }}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </Box>
  );
}   