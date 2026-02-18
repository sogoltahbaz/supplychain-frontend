import React from 'react';
import '../../assets/styles/SmartFeatures.css';

const SmartFeatures = () => {
  const features = [
    {
      title: 'پرداخت امن',
      description: 'مبلغ تا تأیید نهایی خریدار در قرارداد هوشمند بلوکه می‌شود',
      icon: '🛡️',
      color: '#00bcd4'
    },
    {
      title: 'مرجوعی خودکار',
      description: 'پرداخت به صورت خودکار به خریدار بازگردانده می‌شود',
      icon: '🔄',
      color: '#ff4081'
    },
    {
      title: 'تاریخچه شفاف',
      description: 'ثبت غیرقابل تغییر تمام مراحل بر روی بلاکچین',
      icon: '📜',
      color: '#7c4dff'
    }
  ];

  return (
    <section className="featuresSection">
      <div className="container">
        <div className="sectionHeader2">
          <h2>
            <span className="highlight">ویژگی‌های</span> کلیدی
          </h2>
          <p className="sectionSubtitle">قدرت قراردادهای هوشمند در زنجیره تأمین</p>
        </div>

        <div className="featuresContainer">
          <div className="featureCenter">
            <div className="centerCircle">
              <div className="pulseRing"></div>
              <div className="pulseRing delay"></div>
              <div className="centerIcon">⚡</div>
            </div>
            <div className="centerText">
              <h3>زنجیره تأمین هوشمند</h3>
              <p>ترکیب تکنولوژی و شفافیت</p>
            </div>
          </div>

          <div className="featureWheel">
            {features.map((feature, index) => {
              const angle = (index / features.length) * 360;
              return (
                <div 
                  key={index} 
                  className="featureItem"
                  style={{
                    '--angle': `${angle}deg`,
                    '--color': feature.color
                  }}
                >
                  <div className="itemConnector"></div>
                  <div className="itemIcon" style={{ background: feature.color }}>
                    {feature.icon}
                  </div>
                  <div className="itemContent">
                    <h4>{feature.title}</h4>
                    <p>{feature.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default SmartFeatures;