import React from "react";
import { Box, TextField, Button, FormControl, Select, MenuItem, InputAdornment, Paper } from "@mui/material";
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';

export default function SearchAndFilterBar({
  searchTerm, setSearchTerm,
  searchType, setSearchType,
  showFilters, setShowFilters,
  filter, setFilter
}) {
  return (
    <Paper sx={{
      p: 2,
      mb: 3,
      borderRadius: '16px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white'
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          placeholder={searchType === "id" ? "جستجو بر اساس ID..." : "جستجو بر اساس نام..."}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: 'white' }} />
              </InputAdornment>
            ),
            sx: {
              color: 'white',
              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' }
            }
          }}
          sx={{ flex: 1, minWidth: '250px' }}
        />
        <Button
          variant="contained"
          onClick={() => setShowFilters(!showFilters)}
          startIcon={<FilterListIcon />}
          sx={{ borderRadius: '12px', background: 'rgba(255,255,255,0.2)' , gap: '8px'}}
        >
          فیلترها
        </Button>
      </Box>

      {showFilters && (
        <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <FormControl variant="outlined" sx={{ minWidth: 120 }}>
            <Select
              value={searchType}
              onChange={(e) => setSearchType(e.target.value)}
              sx={{ borderRadius: '12px', backgroundColor: 'background.paper' }}
            >
              <MenuItem value="name">نام محصول</MenuItem>
              <MenuItem value="id">شناسه محصول</MenuItem>
            </Select>
          </FormControl>

          <FormControl variant="outlined" sx={{ minWidth: 120 }}>
            <Select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              sx={{ borderRadius: '12px', backgroundColor: 'background.paper' }}
            >
              <MenuItem value="my">محصولات من</MenuItem>
              <MenuItem value="all">همه محصولات</MenuItem>
            </Select>
          </FormControl>
        </Box>
      )}
    </Paper>
  );
}
