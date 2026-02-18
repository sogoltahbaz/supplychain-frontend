import React from "react";
import { Card, CardContent, Typography, Box, Button, CircularProgress } from "@mui/material";

export default function ProductCard({
  product, myAddress, myRole, filter, isMine,
  onRequest, onDetails, onTransfer, onReturn, onChangeStatus, onDelete,
  loadingDelete, isOriginalSupplier 
}) {
  return (
    <Card
      className="product-card2"
      elevation={2}
      sx={{
        borderRadius: "16px",
        transition: "transform 0.2s, box-shadow 0.2s",
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: "0 8px 24px rgba(0,0,0,0.15)"
        }
      }}
    >
      <CardContent className="card-content">
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Typography variant="h6" className="product-title2">
            #{product.id} — {product.name || "بدون نام"}
          </Typography>

          <Box sx={{ display: "flex", gap: 1 }} className="action-buttons">
            {filter !== "my" &&
              myAddress &&
              product.owner?.toLowerCase() !== myAddress.toLowerCase() && (
                <Button
                  size="small"
                  className="request-btn action-button"
                  variant="outlined"
                  disabled={product.ownerRole === "CUSTOMER"}
                  onClick={onRequest}
                  sx={{ borderRadius: "8px", fontWeight: "600" }}
                >
                  درخواست محصول
                </Button>
              )}

            <Button
              variant="outlined"
              size="small"
              className="details-btn action-button"
              onClick={onDetails}
              sx={{ borderRadius: "8px", fontWeight: "600" }}
            >
              جزئیات
            </Button>

            {(filter === "my" || (filter === "all" && isMine)) && (
              <>
                {(myRole === "CUSTOMER" || !isOriginalSupplier) && (
                  <Button
                    size="small"
                    className="transfer-btn action-button"
                    onClick={onReturn}
                    sx={{ borderRadius: "8px", fontWeight: "600" }}
                    color="warning"
                    variant="contained"
                  >
                    ارجاع
                  </Button>
                )}

                {(myRole !== "CUSTOMER" || isOriginalSupplier) && (
                  <Button
                    size="small"
                    className="transfer-btn action-button"
                    onClick={onTransfer}
                    sx={{ borderRadius: "8px", fontWeight: "600" }}
                    variant="contained"
                  >
                    انتقال
                  </Button>
                )}

                <Button
                  size="small"
                  className="status-btn action-button"
                  onClick={onChangeStatus}
                  sx={{ borderRadius: "8px", fontWeight: "600" }}
                >
                  تغییر وضعیت
                </Button>

                {isMine && (
                  <Button
                    variant="outlined"
                    color="error"
                    size="small"
                    onClick={() => onDelete(product)} 
                    sx={{
                      borderRadius: "20px",
                      borderColor: "#f44336",
                      color: "#f44336",
                      "&:hover": {
                        borderColor: "#d32f2f",
                        color: "#d32f2f"
                      }
                    }}
                    disabled={loadingDelete === product.id}
                  >
                    {loadingDelete === product.id ? (
                      <CircularProgress size={24} sx={{ color: "#f44336" }} />
                    ) : (
                      "حذف محصول"
                    )}
                  </Button>
                )}
              </>
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
