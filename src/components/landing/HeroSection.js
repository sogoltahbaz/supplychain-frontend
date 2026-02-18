import React from 'react';
import '../../assets/styles/HeroSection.css';
import supplychain from '../../assets/photo/supplychain2.jpg';

const HeroSection = () => {
  return (
    <div className="heroContainer">
      <div className="heroContent">
        <div className="heroText">
          <h1>
            زنجیره تأمین <span className="highlight">شفاف  </span>
             و <span className="highlight">قابل‌اعتماد</span>
          </h1>
          <p className="heroDescription">
            هر محصول، داستانی دارد. با فناوری بلاک‌چین، این داستان را از مبدا تا مقصد به صورت غیرقابل تغییر ثبت کنید.
          </p>

          <div className="features">
            <div className="feature">
              <div className="featureIcon">🔒</div>
              <div className="featureText">
                <div className="featureTitle">امنیت تضمین شده</div>
                <div className="featureDesc">با رمزنگاری پیشرفته</div>
              </div>
            </div>
            <div className="feature">
              <div className="featureIcon">⚡</div>
              <div className="featureText">
                <div className="featureTitle">ردیابی لحظه‌ای</div>
                <div className="featureDesc">آپدیت‌های زنده</div>
              </div>
            </div>
            <div className="feature">
              <div className="featureIcon">🌐</div>
              <div className="featureText">
                <div className="featureTitle">دسترسی آنلاین</div>
                <div className="featureDesc">از هرجا و هر زمان</div>
              </div>
            </div>
          </div>
        </div>

        <div className="heroVisual">
          <div className="imageWrapper">
            <img 
              src={supplychain} 
              alt="Blockchain Supply Chain Visualization" 
              className="mainImage"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroSection;