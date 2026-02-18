import React from 'react';
import '../../assets/styles/Comparison.css';

const Comparison = () => {
  const data = [
    { feature: 'امنیت داده‌ها', traditional: 'قابل حذف و تغییر توسط ادمین', blockchain: 'غیرقابل تغییر و ابدی' },
    { feature: 'مبنای اعتماد', traditional: 'نیاز به اعتماد به واسطه‌ها و سازمان‌ها', blockchain: 'بدون نیاز به اعتماد' },
    { feature: 'رهگیری کالا', traditional: 'فرآیند دستی، کند و ایزوله', blockchain: 'رهگیری آنی و شفاف' },
    { feature: 'شفافیت سوابق', traditional: 'احتمال دستکاری و فساد در سوابق', blockchain: 'شفافیت کامل برای تمام ذینفعان' },
    { feature: 'هزینه عملیاتی', traditional: 'هزینه‌های بالای بازرسی و نظارت', blockchain: 'کاهش هزینه‌ها با اتوماسیون قرارداد هوشمند' },
  ];

  return (
    <section className="compareSection">
      <div className="compareHeader">
        <h2>مقایسه <span className="highlight">سیستم‌ها</span></h2>
        <p>مقایسه سیستم مدیریت زنجیره تأمین سنتی با راهکار بلاکچینی</p>
      </div>

      <div className="tableContainer">
        <table className="comparisonTable">
          <thead>
            <tr>
              <th>ویژگی</th>
              <th>سیستم‌های سنتی</th>
              <th className="highlightCol">سیستم‌های بلاکچینی</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr key={index}>
                <td className="featureTitle">{row.feature}</td>
                <td className="traditionalCol">{row.traditional}</td>
                <td className="blockchainCol">
                  <span className="checkIcon">✔</span> {row.blockchain}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default Comparison;