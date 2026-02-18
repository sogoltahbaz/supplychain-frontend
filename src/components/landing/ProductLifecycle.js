import React from 'react';
import '../../assets/styles/ProductLifecycle.css';

const ProductLifecycle = () => {
  const lifecycleSteps = [
    { 
      title: 'ثبت تولید', 
      desc: 'تولیدکننده محصول را در بلاکچین ثبت کرده و اطلاعات کامل آن را ذخیره می‌کند.', 
      icon: '🏭',
      color: '#00bcd4'
    },
    { 
      title: 'حمل و نقل', 
      desc: 'مراحل توزیع و لجستیک به صورت شفاف در زنجیره تأمین ثبت و ردیابی می‌شود.', 
      icon: '🚚',
      color: '#4caf50'
    },
    { 
      title: 'تحویل و پرداخت', 
      desc: 'مشتری کالا را تحویل گرفته و پرداخت به صورت خودکار انجام می‌شود.', 
      icon: '💰',
      color: '#ff9800'
    }
  ];

  return (
    <section className="lifecycleSection">
      <div className="container">
        <div className="sectionHeader">
          <h2>
            مراحل <span className="highlight">زنجیره تأمین</span>
          </h2>
          <p className="sectionSubtitle">
            از تولید تا تحویل، همه چیز شفاف و ثبت‌شده
          </p>
        </div>

        <div className="lifecycleSteps">
          {lifecycleSteps.map((step, index) => (
            <div key={index} className="stepCard">
              <div 
                className="stepIconWrapper"
                style={{ borderColor: step.color }}
              >
                <div 
                  className="stepIconBackground"
                  style={{ backgroundColor: `${step.color}20` }}
                >
                  <span className="stepIcon" style={{ color: step.color }}>
                    {step.icon}
                  </span>
                </div>
              </div>
              
              <div className="stepContent">
                <h3 className="stepTitle">{step.title}</h3>
                <p className="stepDesc">{step.desc}</p>
              </div>
              
              {index < lifecycleSteps.length - 1 && (
                <div className="stepArrow">
                  <span>←</span> 
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProductLifecycle;