import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, useNavigate, Navigate } from 'react-router-dom';

import { ethers } from 'ethers';
import SupplyChainABI from './contracts/SupplyChainABI.json';
import { CONTRACT_ADDRESS } from './constants/constants';

import WalletLogin from './components/WalletLogin';
import HomePage from './components/landing/HomePage';
import CreateProduct from './components/supplier/panels/CreateProduct';
import ProductDetails from './components/ProductDetails';
import SelectRole from './components/SelectRole';
import MyProducts from './components/Products';
import { RequireNoRole } from './components/guards';
import AdminDashboard from "./components/admin/AdminDashboard";
import SupplierDashboard from './components/supplier/SupplierDashboard';
import CustomerDashboard from './components/customer/CustomerDashboard';
import FAQPage from './components/FAQPage';
import AdvancedDashboard from './components/AdvancedDashboard'; 
import SupplyChainDashboard from './components/SupplyChainDashboard';

import './index.css';

const ABI = SupplyChainABI.abi;

async function detectRole() {
  try {
    if (!window.ethereum || !CONTRACT_ADDRESS) return 'NONE';
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    await provider.send('eth_requestAccounts', []);
    const signer = provider.getSigner();
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
    const me = await signer.getAddress();
    const roleB32 = await contract.getUserRole(me);

    const ADMIN    = ethers.utils.id('ADMIN');
    const SUPPLIER = ethers.utils.id('SUPPLIER');
    const CUSTOMER = ethers.utils.id('CUSTOMER');

    if (roleB32 === ADMIN) return 'ADMIN';
    if (roleB32 === SUPPLIER) return 'SUPPLIER';
    if (roleB32 === CUSTOMER) return 'CUSTOMER';
    return 'NONE';
  } catch {
    return 'NONE';
  }
}

const MainApp = () => {
  const [walletAddress, setWalletAddress] = useState(null);
  const navigate = useNavigate();

  const handleProductCreated = (res) => {
    if (res?.productId) navigate(`/product/${res.productId}`);
    else navigate('/my-products');
  };

  return (
    <Routes>
      <Route path="/" element={<HomePage walletAddress={walletAddress} />} />

      <Route
        path="/login"
        element={
          <WalletLogin
            setWalletAddress={setWalletAddress}
            onLoginSuccess={async () => {
              const role = await detectRole();
              if (role === 'ADMIN') return navigate('/admin');
              if (role === 'SUPPLIER') return navigate('/supplier-dashboard');
              if (role === 'CUSTOMER') return navigate('/customer-dashboard');
              return navigate('/select-role');
            }}
          />
        }
      />

      <Route
        path="/createproduct"
        element={<CreateProduct walletAddress={walletAddress} onSubmitProduct={handleProductCreated} />}
      />
      <Route path="/product/:code" element={<ProductDetails walletAddress={walletAddress} />} />
      <Route path="/my-products" element={<MyProducts />} />
      <Route path="/transfer/:productId" element={<MyProducts />} />
      <Route
        path="/select-role"
        element={
          <RequireNoRole>
            <SelectRole />
          </RequireNoRole>
        }
      />
      <Route path="/faq" element={<FAQPage />} />
      <Route path="/analytics" element={<AdvancedDashboard />} />
      <Route path="/dashboard" element={<SupplyChainDashboard />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/supplier-dashboard" element={<SupplierDashboard />} />
      <Route path="/customer-dashboard" element={<CustomerDashboard />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <MainApp />
    </BrowserRouter>
  </React.StrictMode>
);