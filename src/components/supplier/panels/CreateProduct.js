import React, { useRef, useState } from "react";
import { Box, TextField, Button, Typography, Divider } from "@mui/material";
import "../../../assets/styles/CreateProduct.css";
import PersianDatePicker from "../../PersianDatePicker";
import FingerprintIcon from "@mui/icons-material/Fingerprint";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS , SEPOLIA_HEX , READ_RPC} from "../../../constants/constants";
import SupplyChainABI from "../../../contracts/SupplyChainABI.json";
import { DateObject } from "react-multi-date-picker";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { uploadFile_DANGER, uploadJSON_DANGER, gatewayURL } from "../../../services/ipfs";

const ABI = SupplyChainABI.abi;

const toUnixSeconds = (val) => {
  if (!val) return null;
  if (val instanceof DateObject) return Math.floor(val.toDate().getTime() / 1000);
  if (val instanceof Date) return Math.floor(val.getTime() / 1000);
  return Math.floor(new Date(val).getTime() / 1000);
};

const CreateProduct = ({ onSubmitProduct }) => {
  const [productData, setProductData] = useState({
    name: "",
    price: "",
    origin: "",
    expiryDateRaw: null,
    expiryDateUnix: null,
    storageConditions: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [uploadedDocs, setUploadedDocs] = useState([]);
  const [lastCid, setLastCid] = useState(null);
  const [lastTokenURI, setLastTokenURI] = useState(null);
  const fileInputRef = useRef(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProductData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleDateChange = (val) => {
    const unix = toUnixSeconds(val);
    if (!unix) return;
    setProductData((prev) => ({
      ...prev,
      expiryDateRaw: val,
      expiryDateUnix: unix,
    }));
    setErrors((prev) => ({ ...prev, expiryDate: "" }));
  };

  const validate = () => {
    if (!productData.name.trim()) { setErrors({ name: "نام محصول الزامی است" }); toast.error("نام محصول الزامی است"); return false; }
    if (!String(productData.price).trim() || isNaN(Number(productData.price))) { setErrors({ price: "قیمت معتبر وارد کنید" }); toast.error("قیمت معتبر وارد کنید"); return false; }
    if (!productData.origin.trim()) { setErrors({ origin: "کشور مبدأ الزامی است" }); toast.error("کشور مبدأ الزامی است"); return false; }
    if (!productData.expiryDateUnix) { setErrors({ expiryDate: "تاریخ انقضا الزامی است" }); toast.error("تاریخ انقضا الزامی است"); return false; }
    setErrors({});
    return true;
  };

  const ensureSepolia = async () => {
    const chainId = await window.ethereum.request({ method: "eth_chainId" });
    if (chainId !== SEPOLIA_HEX) {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_HEX }],
      });
      toast.info("به شبکه Sepolia سوییچ شد.");
      return false;
    }
    return true;
  };

  const handlePickDocs = () => fileInputRef.current?.click();

  const handleDocsSelected = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setPendingFiles((prev) => [...prev, ...files]);
    e.target.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      if (!window.ethereum) { toast.error("MetaMask نصب نیست!"); return; }
      setSubmitting(true);

      const ok = await ensureSepolia();
      if (!ok) { setSubmitting(false); return; }

      const addr = (CONTRACT_ADDRESS || "").trim();
      if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) { toast.error("CONTRACT_ADDRESS نامعتبر است."); setSubmitting(false); return; }

      const walletProvider = new ethers.providers.Web3Provider(window.ethereum);
      let code = await walletProvider.getCode(addr);
      if (code === "0x" && READ_RPC) {
        const readProvider = new ethers.providers.JsonRpcProvider(READ_RPC);
        code = await readProvider.getCode(addr);
      }
      if (code === "0x") { toast.warning("در این شبکه، در این آدرس هیچ قراردادی پیدا نشد."); setSubmitting(false); return; }

      let docs = [];
      if (pendingFiles.length > 0) {
        for (const f of pendingFiles) {
          const uri = await uploadFile_DANGER(f);
          const cid = uri.replace(/^ipfs:\/\//, "");
          docs.push({ name: f.name, cid, uri, gateway: gatewayURL(cid, "lighthouse") });
        }
        setUploadedDocs(docs);
      }

      const metadata = {
        name: productData.name || "Product",
        description: "SupplyChain NFT metadata",
        image: "https://via.placeholder.com/512",
        attributes: [
          { trait_type: "origin", value: productData.origin || "-" },
          { trait_type: "price", value: String(productData.price) }, 
          { trait_type: "expiry_at", value: productData.expiryDateUnix },
          { trait_type: "storage_conditions", value: productData.storageConditions || "-" },
        ],
        documents: docs.map((d) => ({ name: d.name, uri: `ipfs://${d.cid}` })),
      };

      let tokenURI;
      let cid = null;
      try {
        tokenURI = await uploadJSON_DANGER(metadata);
        cid = tokenURI.replace(/^ipfs:\/\//, "");
      } catch {
        tokenURI = "data:application/json;utf-8," + encodeURIComponent(JSON.stringify(metadata));
      }

      const signer = await walletProvider.getSigner();
      const contract = new ethers.Contract(addr, ABI, signer);

      const paused = await contract.paused();
      if (paused) { toast.warning("⏸️ قرارداد در حالت Pause است."); setSubmitting(false); return; }

      const me = await signer.getAddress();
      const has = await contract.hasSelectedRole(me);
      if (!has) {
        const SUPPLIER = await contract.SUPPLIER();
        const txRole = await contract.selectInitialRole(SUPPLIER);
        await txRole.wait();
        toast.success("نقش Supplier برای شما ثبت شد.");
      }

      const priceInWei = ethers.utils.parseEther(productData.price); 
      const expiryDate = productData.expiryDateUnix;

      let tx;
      if (contract.functions && contract.functions.createProductAsSupplierV2) {
        tx = await contract.createProductAsSupplierV2(
          productData.name,
          priceInWei, 
          expiryDate,
          tokenURI,
          productData.origin,
          productData.storageConditions || "",
          { gasLimit: 900000 }
        );
      } else {
        tx = await contract.createProductAsSupplier(
          productData.name,
          priceInWei,  
          expiryDate,
          tokenURI,
          productData.origin,
          { gasLimit: 800000 }
        );
      }

      const receipt = await tx.wait();

      setLastCid(cid);
      setLastTokenURI(tokenURI);
      setPendingFiles([]);

      onSubmitProduct?.({
        ...productData,
        price: String(priceInWei), 
        expiryDate,
        txHash: tx.hash,
        cid,
        tokenURI,
        documents: docs,
        receipt,
      });

      const gateway = cid ? gatewayURL(cid, "lighthouse") : "(data:URI)";
      const docsList = docs.length ? "\n" + docs.map((d) => `• ${d.name}: ${gatewayURL(d.cid, "lighthouse")}`).join("\n") : "";

      toast.success(`✅ محصول ثبت شد!\nTokenURI: ${tokenURI}\nGateway: ${gateway}${docsList}`, { autoClose: 6000 });
    } catch (err) {
      const msg = err?.reason || err?.error?.message || err?.message || "ثبت محصول در بلاک‌چین با خطا مواجه شد.";
      toast.error(`❌ ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  const labelStyle = {
    direction: "rtl",
    textAlign: "right",
    right: 20,
    left: "auto",
    transformOrigin: "top right",
    fontFamily: "Vazirmatn, sans-serif",
  };
  const helperTextProps = {
    style: { textAlign: "right", direction: "rtl", marginRight: "8px", fontFamily: "Vazirmatn, sans-serif" },
  };

  return (
    <Box className="createProduct-root">
      <Box className="createProduct-card">
        <Typography variant="h5" className="form-title">
          <FingerprintIcon sx={{ fontSize: 32, ml: 1, verticalAlign: "middle", color: "#36d1dc" }} />
          ثبت دارایی دیجیتال
        </Typography>

        <form onSubmit={handleSubmit} dir="rtl">
          <Box className="form-grid">
            <Box className="half-width">
              <TextField
                fullWidth
                variant="filled"
                label="نام محصول"
                name="name"
                value={productData.name}
                onChange={handleChange}
                InputProps={{ style: { textAlign: "right" } }}
                InputLabelProps={{ style: labelStyle }}
                error={!!errors.name}
                helperText={errors.name}
                FormHelperTextProps={helperTextProps}
              />
            </Box>

            <Box className="half-width">
              <TextField
                fullWidth
                variant="filled"
                label="قیمت محصول(اتر)"
                name="price"
                type="number"
                inputProps={{
                  min: 0.000000000000000001,
                  step: "0.000000000000000001"
                }}
                value={productData.price}
                onChange={handleChange}
                InputProps={{ style: { textAlign: "right" } }}
                InputLabelProps={{ style: labelStyle }}
                error={!!errors.price}
                helperText={errors.price}
                FormHelperTextProps={helperTextProps}
              />
            </Box>

            <Box className="half-width">
              <TextField
                fullWidth
                variant="filled"
                label="مبدأ محصول"
                name="origin"
                value={productData.origin}
                onChange={handleChange}
                InputProps={{ style: { textAlign: "right" } }}
                InputLabelProps={{ style: labelStyle }}
                error={!!errors.origin}
                helperText={errors.origin}
                FormHelperTextProps={helperTextProps}
              />
            </Box>

            <Box className="half-width">
              <PersianDatePicker value={productData.expiryDateRaw} onChange={handleDateChange} />
              {errors.expiryDate && (
                <Typography
                  variant="caption"
                  color="error"
                  sx={{ display: "block", textAlign: "right", direction: "rtl", mr: 1, fontFamily: "Vazirmatn, sans-serif" }}
                >
                  {errors.expiryDate}
                </Typography>
              )}
            </Box>

            <Box className="half-width">
              <TextField
                fullWidth
                variant="filled"
                label="شرایط نگهداری/حمل (اختیاری)"
                name="storageConditions"
                value={productData.storageConditions}
                onChange={handleChange}
                placeholder="مثلاً: دمای ۲ تا ۸ درجه"
                InputProps={{ style: { textAlign: "right" } }}
                InputLabelProps={{ style: labelStyle }}
              />
            </Box>

            <Box className="half-width" sx={{ display: "flex", gap: 1 }}>
              <Button fullWidth type="submit" disabled={submitting} variant="contained" color="primary" sx={{ fontWeight: "bold", borderRadius: 3 }}>
                {submitting ? "در حال ثبت..." : "ثبت محصول"}
              </Button>

              <Button
                fullWidth
                type="button"
                variant="contained"
                color="secondary"
                startIcon={<UploadFileIcon />}
                onClick={handlePickDocs}
                sx={{ fontWeight: "bold", borderRadius: 3, "& .MuiButton-startIcon": { marginLeft: "5px" } }}
              >
                آپلود مدارک
              </Button>

              <input ref={fileInputRef} type="file" multiple hidden onChange={handleDocsSelected} />
            </Box>
          </Box>
        </form>

        {pendingFiles.length > 0 && (
          <Box sx={{ mt: 1, pl: 1 }}>
            {pendingFiles.map((f, i) => (
              <Typography key={i} variant="caption" sx={{ display: "block", color: "#666" }}>
                • {f.name}
              </Typography>
            ))}
          </Box>
        )}

        {(lastCid || lastTokenURI) && (
          <>
            <Divider sx={{ my: 2 }} />
            <Box sx={{ p: 2, borderRadius: 2, background: "#f6f8fa", direction: "ltr" }}>
              {lastCid && (
                <Typography variant="body2" sx={{ mb: 1 }}>
                  Metadata CID: <code>{lastCid}</code>
                </Typography>
              )}
              {lastCid && (
                <Typography variant="body2" sx={{ mb: 1 }}>
                  Gateway:{" "}
                  <a href={gatewayURL(lastCid, "lighthouse")} target="_blank" rel="noreferrer">
                    {gatewayURL(lastCid, "lighthouse")}
                  </a>
                </Typography>
              )}
              {lastTokenURI && (
                <Typography variant="body2">
                  tokenURI: <code style={{ wordBreak: "break-all" }}>{lastTokenURI}</code>
                </Typography>
              )}
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
};

export default CreateProduct;
