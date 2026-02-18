import React from 'react';
import { Link } from 'react-router-dom';
import '../../assets/styles/Footer.css';

const Footer = () => {
  return (
    <footer className="footerContainer" id="footer">
      <div className="footerContent">
        <div className="footerSection about">
          <div className="footerLogo">
            <span className="logoIcon">🔗</span>
            <span className="logoText">Chain<span className="highlight">Supply</span></span>
          </div>
          <p className="footerDescription">
            زنجیره تأمین هوشمند مبتنی بر بلاکچین. 
            شفافیت کامل، امنیت بالا و رهگیری لحظه‌ای از تولید تا مصرف.
          </p>
        </div>

        <div className="footerSection links">
          <h4 className="sectionTitle">سوالات متداول</h4>
          <ul className="footerLinks">
            <li>
              <Link to="/faq" className="footerLink faqLink">
                پرسش و پاسخ
              </Link>
            </li>
          </ul>
        </div>

        <div className="footerSection network">
          <h4 className="sectionTitle">شبکه فعال</h4>
          <div className="networkInfo">
            <div className="networkItem">
              <div className="networkLabel">شبکه:</div>
              <div className="networkValue">Sepolia Testnet</div>
            </div>
            <div className="networkItem">
              <div className="networkLabel">استاندارد:</div>
              <div className="networkValue">ERC-721 (NFT)</div>
            </div>
            <div className="networkItem">
              <div className="networkLabel">وضعیت:</div>
              <div className="networkStatus">
                <span className="statusDot active"></span>
                <span>آنلاین</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;