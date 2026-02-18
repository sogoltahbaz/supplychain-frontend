import React, { useRef, useEffect, useState } from "react";
import DatePicker, { DateObject } from "react-multi-date-picker";
import { FormControl, InputLabel, FilledInput } from "@mui/material";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

const PersianDatePicker = ({ value, onChange, label = "تاریخ انقضا" }) => {
  const inputRef = useRef(null);
  const datePickerRef = useRef(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (inputRef.current && value) {
      if (value instanceof DateObject) {
        inputRef.current.value = value.format("YYYY-MM-DD");
      } else {
        try {
          inputRef.current.value = new DateObject(value).format("YYYY-MM-DD");
        } catch {
          inputRef.current.value = "";
        }
      }
    }
  }, [value]);

  const handleClick = () => {
    setFocused(true);
    if (datePickerRef.current) {
      datePickerRef.current.openCalendar();
    }
  };

  const handleBlur = () => {
    setFocused(false);
  };

  return (
    <FormControl variant="filled" fullWidth>
      <InputLabel
        shrink={!!value || focused}
        style={{
          direction: "rtl",
          right: 20,
          left: "auto",
          transformOrigin: "top right",
          fontFamily: "Vazirmatn, sans-serif",
        }}
      >
        {label}
      </InputLabel>
      <FilledInput
        inputRef={inputRef}
        onClick={handleClick}
        onBlur={handleBlur}
        readOnly
        disableUnderline
        fullWidth
        style={{
          direction: "rtl",
          textAlign: "right",
          backgroundColor: "rgba(0, 0, 0, 0.06)",
          borderRadius: "4px 4px 0 0",
          borderBottom: focused
            ? "2px solid #1976d2"
            : "1px solid rgba(0, 0, 0, 0.42)",
          fontFamily: "Vazirmatn, sans-serif",
          fontSize: "16px",
          width: "100%",
          boxSizing: "border-box",
          transition: "border-bottom 0.2s ease-in-out",
        }}
      />

      <DatePicker
        ref={datePickerRef}
        value={value}
        onChange={onChange}
        calendar={persian}
        locale={persian_fa}
        format="YYYY-MM-DD"
        minDate={new DateObject()}
        style={{ display: "none" }}
      />

    </FormControl>
  );
};

export default PersianDatePicker;
