import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; 
import '../../assets/styles/Header.css';

const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleConnectClick = () => {
    navigate('/login');
  };

  return (
    <header className={`mainHeader ${scrolled ? 'scrolled' : ''}`}>
      <div className="headerContainer">
        <div className="logo">
          <span className="logoIcon">🔗</span>
          <span className="logoText">SupplyChain</span>
        </div>

        <nav className="navMenu">
          <ul>
            <li><a href="analytics">گزارش جامع</a></li>
            <li><a href="dashboard">رهگیری هوشمند کالا</a></li>
          </ul>
        </nav>

        <div className="headerActions">
          <button className="connectWalletBtn" onClick={handleConnectClick}>
            <span className="dot disconnected"></span>
            اتصال کیف پول
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
