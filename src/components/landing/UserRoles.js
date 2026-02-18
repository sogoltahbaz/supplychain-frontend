import React from 'react';
import '../../assets/styles/UserRoles.css';

const UserRoles = () => {
  const roles = [
    {
      title: 'تولیدکننده',
      subtitle: 'Producer',
      features: [
        'ثبت محصول جدید در شبکه',
        'بارگذاری مستندات در IPFS',
        'تعیین قیمت و شرایط',
        'مدیریت موجودی'
      ],
      icon: '🏭',
      color: '#00bcd4'
    },
    {
      title: 'لجستیک',
      subtitle: 'Logistics',
      features: [
        'تأیید دریافت محموله‌ها',
        'به‌روزرسانی موقعیت کالا',
        'تغییر وضعیت محصول',
        'مدیریت انتقال'
      ],
      icon: '🚚',
      color: '#4caf50'
    },
    {
      title: 'مشتری',
      subtitle: 'Customer',
      features: [
        'رهگیری اصالت کالا',
        'خرید امن با ضمانت',
        'ثبت نظر و امتیاز',
        'مشاهده تاریخچه'
      ],
      icon: '🛍️',
      color: '#ff9800'
    }
  ];

  return (
    <section className="rolesSection">
      <div className="container">
        <div className="sectionHeader">
          <h2>نقش‌های <span className="highlight">کلیدی</span></h2>
          <p className="sectionSubtitle">هر نقش ابزارهای مدیریتی اختصاصی دارد</p>
        </div>
        
        <div className="rolesGrid">
          {roles.map((role, index) => (
            <div key={index} className="roleCard">
              <div className="cardTop">
                <div 
                  className="iconCircle"
                  style={{ backgroundColor: `${role.color}20`, borderColor: role.color }}
                >
                  <span className="roleIcon" style={{ color: role.color }}>
                    {role.icon}
                  </span>
                </div>
                <div className="titleBox">
                  <h3>{role.title}</h3>
                  <span className="subtitle">{role.subtitle}</span>
                </div>
              </div>
              
              <div className="cardBody">
                <ul className="featuresList">
                  {role.features.map((feature, i) => (
                    <li key={i}>
                      <span className="dot" style={{ backgroundColor: role.color }}></span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="cardLine" style={{ backgroundColor: role.color }}></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default UserRoles;