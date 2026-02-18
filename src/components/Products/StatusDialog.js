import React, { useEffect, useMemo } from "react";
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Select, MenuItem, FormControl, CircularProgress
} from "@mui/material";

export default function StatusDialog({
  open, onClose, newStatus, setNewStatus,
  STATUS_OPTIONS, txLoading, doChangeStatus,
  myRole, currentStatus, isOriginalSupplier, returnedToOriginalAddr, myAddress
}) {
  const statusOrder = [
    "Created",
    "Packed",
    "ShippedToSupplier",
    "ShippedToCustomer",
    "ReceivedBySupplier",
    "DeliveredToCustomer",
    "Returned",
    "Expired",
  ];

  const faLabel = {
    Created: "ایجاد شده",
    Packed: "بسته‌بندی شده",
    ShippedToSupplier: "ارسال به تأمین‌کننده",
    ShippedToCustomer: "ارسال به مشتری",
    ReceivedBySupplier: "دریافت توسط تأمین‌کننده",
    DeliveredToCustomer: "تحویل به مشتری",
    Returned: "مرجوع شده",
    Expired: "منقضی شده",
  };

  const allowedStatusValues = useMemo(() => {
    if (myRole === "CUSTOMER") {
      return ["DeliveredToCustomer"];
    }

    if (myRole === "SUPPLIER") {
      if (isOriginalSupplier === true) {
        let options = ["Created", "Packed", "ShippedToSupplier", "ShippedToCustomer"];
        const zeroAddress = "0x0000000000000000000000000000000000000000";
        if (
          returnedToOriginalAddr !== zeroAddress &&
          returnedToOriginalAddr?.toLowerCase() === myAddress?.toLowerCase()
        ) {
          options.unshift("ReceivedBySupplier");
        }
        return options;
      }
      
      let intermediaryOptions = ["ShippedToSupplier", "ShippedToCustomer", "Returned"];
      intermediaryOptions.unshift("ReceivedBySupplier");
      return intermediaryOptions;
    }
    return STATUS_OPTIONS.map(s => s.value);
  }, [myRole, isOriginalSupplier, STATUS_OPTIONS, returnedToOriginalAddr, myAddress]);

  const allowedStatuses = useMemo(() => {
    const set = new Set(allowedStatusValues);
    const filtered = STATUS_OPTIONS.filter(opt => set.has(opt.value));
    
    return [...filtered].sort((a, b) => {
      if (a.value === "ReceivedBySupplier") return -1;
      if (b.value === "ReceivedBySupplier") return 1;
      return 0;
    });
  }, [STATUS_OPTIONS, allowedStatusValues]);

  return (
    <Dialog
      open={open}
      onClose={(event, reason) => reason !== "backdropClick" && onClose()}
      fullWidth
      maxWidth="sm"
      PaperProps={{ className: "dialog-paper", sx: { borderRadius: "16px" } }}
      disableEscapeKeyDown
    >
      <DialogTitle
        sx={{
          color: "white",
          fontWeight: "bold",
          backgroundColor: "transparent",
          borderBottom: "1px solid rgba(0, 0, 0, 0.1)",
          padding: "1rem",
        }}
      >
        تغییر وضعیت
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        <FormControl fullWidth sx={{ mt: 1 }}>
          <Select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
            inputProps={{ dir: "rtl", className: "text-field-input" }}
            sx={{ color: "white", borderRadius: "12px" }}
          >
            {allowedStatuses.map((option) => {
              let isDisabled = currentStatus === option.value;

              if (myRole === "SUPPLIER" && isOriginalSupplier) {
                if (currentStatus === "Created") {
                  if (option.value === "ReceivedBySupplier") isDisabled = true;
                } else if (currentStatus === "Packed") {
                  if (["Created", "ReceivedBySupplier"].includes(option.value)) isDisabled = true;
                } else if (["ShippedToSupplier", "ShippedToCustomer"].includes(currentStatus)) {
                  if (["Created", "Packed", "ReceivedBySupplier"].includes(option.value)) isDisabled = true;
                }
              }

              const finalDisabled = isDisabled && option.value !== "ShippedToSupplier";

              return (
                <MenuItem
                  key={option.value}
                  value={option.value}
                  disabled={finalDisabled}
                >
                  {faLabel[option.value] || option.label}
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
      </DialogContent>

      <DialogActions
        sx={{ display: "flex", justifyContent: "flex-end", padding: "16px", gap: 1 }}
      >
        <Button onClick={onClose} sx={{ borderRadius: "8px" }}>
          انصراف
        </Button>

        <Button
          onClick={doChangeStatus}
          variant="contained"
          className="status-btn"
          disabled={txLoading || !newStatus}
          sx={{ borderRadius: "8px", fontWeight: "600" }}
        >
          {txLoading ? (
            <CircularProgress size={20} sx={{ color: "white" }} />
          ) : (
            "تغییر وضعیت"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
}