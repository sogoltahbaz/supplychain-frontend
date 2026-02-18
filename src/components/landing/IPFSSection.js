import React from 'react';
import '../../assets/styles/IPFSSection.css';

const IPFSSection = () => {
  return (
    <section className="ipfsSection">
      <div className="ipfsContainer">
        <div className="ipfsContent">
          <h2>شفافیت کامل با <span className="highlight">ذخیره‌سازی غیرمتمرکز</span></h2>
          <p>
            در سیستم‌های سنتی، فایل‌ها در یک سرور مرکزی قابل تغییر ذخیره می‌شوند. 
            در پلتفرم ما، مستندات هر محصول (عکس، ضمانت‌نامه، گواهی اصالت) در شبکه <strong>IPFS</strong> ذخیره شده 
            و هش (Hash) غیرقابل تغییر آن در بلاکچین ثبت می‌شود.
          </p>
          
          <div className="ipfsFeatures">
            <div className="iFeature">
              <span className="iCheck">✔</span>
              <span>عدم امکان حذف یا دستکاری مستندات کالا</span>
            </div>
            <div className="iFeature">
              <span className="iCheck">✔</span>
              <span>دسترسی دائمی به شناسنامه فنی محصول از طریق Content Hash</span>
            </div>
            <div className="iFeature">
              <span className="iCheck">✔</span>
              <span>اتصال مستقیم فایل‌های چندرسانه‌ای به توکن‌های NFT کالا</span>
            </div>
          </div>
        </div>

        <div className="ipfsVisual">
          <div className="cloudCircle">
            <div className="cloudIcon">☁️</div>
            <div className="dataNodes">
              <div className="node n1">PDF</div>
              <div className="node n2">IMG</div>
              <div className="node n3">DOC</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default IPFSSection;