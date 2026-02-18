import React, { useState, useEffect } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button, CircularProgress, Typography } from "@mui/material";
import { ethers } from "ethers";

export default function TransferDialog({
  open, onClose, recipient, setRecipient, recipientDisabled,
  dialogMode, txLoading, transferTarget, doTransfer,
  contract, provider
}) {
  const [recipientRole, setRecipientRole] = useState("");
  const [finalRecipient, setFinalRecipient] = useState("");
  const [finalRecipientRole, setFinalRecipientRole] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loadingRole, setLoadingRole] = useState(false);
  const [isTransferButtonDisabled, setIsTransferButtonDisabled] = useState(true);

  const ROLE_OPTIONS = [
    { value: "SUPPLIER", label: "تأمین کننده", color: "#e3f2fd" },
    { value: "ADMIN", label: "مدیر سیستم", color: "#ffebee" },
    { value: "CUSTOMER", label: "خریدار", color: "#e8f5e9" },
    { value: "NONE", label: "بدون نقش", color: "#f5f5f5" },
    { value: "CUSTOM", label: "نقش سفارشی", color: "#f5f5f5" }
  ];

  const roleToBytes32 = (role) => ethers.utils.id(String(role).toUpperCase());
  const fromBytes32 = (b32) => {
    const s = typeof b32 === "string" ? b32 : "";
    if (!s || s === ethers.constants.HashZero) return "NONE";
    for (const r of ROLE_OPTIONS) {
      if (r.value !== "NONE" && r.value !== "CUSTOM" && s === roleToBytes32(r.value)) {
        return r.value;
      }
    }
    return "CUSTOM";
  };

  const handleRecipientChange = (e) => {
    const recipientAddress = e.target.value;
    setRecipient(recipientAddress);
    console.log(`Recipient Address (onChange): ${recipientAddress}`);
  };

  const handleFinalRecipientChange = (e) => {
    const finalRecipientAddress = e.target.value;
    setFinalRecipient(finalRecipientAddress);
    console.log(`Final Recipient Address (onChange): ${finalRecipientAddress}`);
  };

  const validateAddressLength = (address) => {
    return address && address.length === 42;
  };

  useEffect(() => {
    const checkRecipientRole = async () => {
      if (!recipient) return;
      setLoadingRole(true);
      try {
        const roleBytes32 = await contract.getUserRole(recipient);
        const roleName = fromBytes32(roleBytes32);
        console.log(`Recipient Address: ${recipient}, Role: ${roleName}`);

        setRecipientRole(roleName);

        if (roleName === "NONE") {
          setErrorMessage("این کاربر نقشی ندارد.");
          setIsTransferButtonDisabled(true);
        } else {
          setErrorMessage("");
          setIsTransferButtonDisabled(false);
        }

      } catch (err) {
        setErrorMessage("آدرس وارد شده صحیح نیست.");
        setIsTransferButtonDisabled(true);
      } finally {
        setLoadingRole(false);
      }
    };

    checkRecipientRole();
  }, [recipient, contract]);

  useEffect(() => {
    if (recipient && dialogMode === "return") {
      setFinalRecipient("");  
      setIsTransferButtonDisabled(false);  
    }
  }, [recipient, dialogMode]);

  useEffect(() => {
    if (recipient) {
      if (recipientRole === "SUPPLIER" && dialogMode === "transfer" && finalRecipient) {
        setIsTransferButtonDisabled(false);
      } else if (recipientRole !== "SUPPLIER" || dialogMode === "return") {
        setIsTransferButtonDisabled(false);  
      } else {
        setIsTransferButtonDisabled(true);
      }
    } else {
      setIsTransferButtonDisabled(true);
    }
  }, [recipient, finalRecipient, recipientRole, dialogMode]);

  const handleTransfer = async () => {
    if (!contract) {
      setErrorMessage("قرارداد بارگذاری نشده است.");
      return;
    }

    if (!validateAddressLength(recipient)) {
      setErrorMessage("آدرس کیف پول مقصد معتبر نیست.");
      return;
    }

    if (recipientRole === "SUPPLIER" && dialogMode === "transfer" && !validateAddressLength(finalRecipient)) {
      setErrorMessage("آدرس مشتری نهایی معتبر نیست.");
      return;
    }

    try {
      setErrorMessage("");
      setLoadingRole(true);

      const roleBytes32 = await contract.getUserRole(recipient);
      const roleName = fromBytes32(roleBytes32);
      setRecipientRole(roleName);

      if (recipientRole === "SUPPLIER" && dialogMode === "transfer") {
        if (!finalRecipient) return setErrorMessage("آدرس مشتری نهایی را وارد کنید.");

        const finalRoleBytes32 = await contract.getUserRole(finalRecipient);
        const finalRoleName = fromBytes32(finalRoleBytes32);
        setFinalRecipientRole(finalRoleName);

        if (finalRoleName !== "CUSTOMER") {
          return setErrorMessage("کاربر نهایی باید نقش مشتری داشته باشد.");
        }
      }

      await doTransfer(recipient, finalRecipient || ethers.constants.AddressZero);

    } catch (err) {
      console.error("Error during transfer:", err);
      setErrorMessage("خطا در انتقال. لطفاً بررسی کنید.");
    } finally {
      setLoadingRole(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={(event, reason) => reason !== "backdropClick" && onClose()}
      fullWidth
      maxWidth="sm"
      PaperProps={{ className: "dialog-paper", sx: { borderRadius: "16px" } }}
      disableEscapeKeyDown
    >
      <DialogTitle sx={{
        color: 'white',
        fontWeight: 'bold',
        backgroundColor: 'transparent',
        borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
        padding: '1rem'
      }}>
        {dialogMode === "return" ? "ارجاع به تامین‌کننده" : "انتقال مالکیت"} {transferTarget ? `#${transferTarget.id}` : ""}
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        <TextField
          fullWidth
          placeholder="آدرس کیف پول مقصد (0x...)"
          value={recipient}
          onChange={handleRecipientChange}
          disabled={recipientDisabled}
          helperText={dialogMode === "return" ? "ارجاع فقط به تامین‌کننده‌ی قبلی مجاز است." : ""}
          inputProps={{ dir: "rtl", className: "text-field-input" }}
          FormHelperTextProps={{ sx: { color: 'white', direction: 'rtl', textAlign: 'right' } }}
          InputProps={{
            sx: {
              borderRadius: '12px',
              color: 'white',
              backgroundColor: "#333",
              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
            }
          }}
        />

        {dialogMode !== "return" && recipientRole === "SUPPLIER" && (
          <>
            <Typography
              variant="subtitle2"
              sx={{ mt: 2, mb: 1, color: "gray", textAlign: "right" }}
            >
              این کاربر تأمین‌کننده است، لطفاً آدرس مشتری نهایی را وارد کنید:
            </Typography>
            <TextField
              fullWidth
              placeholder="آدرس مشتری نهایی"
              value={finalRecipient}
              onChange={handleFinalRecipientChange}
              inputProps={{ dir: "rtl", className: "text-field-input" }}
              FormHelperTextProps={{ sx: { color: 'white', direction: 'rtl', textAlign: 'right' } }}
              helperText={finalRecipientRole ? `نقش کاربر نهایی: ${finalRecipientRole === 'SUPPLIER' ? 'تأمین کننده' : finalRecipientRole === 'CUSTOMER' ? 'مشتری' : finalRecipientRole}` : ""}
              InputProps={{
                sx: {
                  borderRadius: '12px',
                  color: 'white',
                  backgroundColor: "#333",
                  '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                }
              }}
            />
          </>
        )}

        {errorMessage && (
          <Typography color="error" sx={{ mt: 2, textAlign: "right" }}>
            {errorMessage}
          </Typography>
        )}
      </DialogContent>

      <DialogActions sx={{ display: "flex", justifyContent: "flex-end", padding: "16px", gap: 1 }}>
        <Button onClick={onClose} sx={{ borderRadius: '8px' }}>انصراف</Button>
        <Button
          onClick={handleTransfer}
          variant="contained"
          className="transfer-btn"
          disabled={txLoading || loadingRole || isTransferButtonDisabled || recipientRole === "NONE"}
          sx={{ borderRadius: '8px', fontWeight: '600' }}
        >
          {loadingRole ? <CircularProgress size={20} sx={{ color: "white" }} /> : (dialogMode === "return" ? "ارجاع" : "انتقال")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}