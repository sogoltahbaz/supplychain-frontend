import React, { useState } from 'react';
import Header from './landing/Header';
import Footer from './landing/Footer';
import '../assets/styles/FAQPage.css';

const FAQPage = () => {
  const [activeIndex, setActiveIndex] = useState(null);

  const faqs = [
    {
      question: "آیا برای رهگیری محصول نیاز به پرداخت هزینه (Gas Fee) دارم؟",
      answer: "خیر، مشاهده تاریخچه و رهگیری محصولات در این پلتفرم کاملاً رایگان است. هزینه تراکنش شبکه تنها زمانی لازم است که بخواهید محصول جدیدی ثبت کنید یا وضعیت مالکیت آن را تغییر دهید."
    },
    {
      question: "تکنولوژی NFT چگونه به زنجیره تأمین کمک می‌کند؟",
      answer: "هر محصول به عنوان یک توکن غیرمثلی (NFT) با استاندارد ERC-721 ثبت می‌شود. این یعنی هر کالا شناسنامه دیجیتال منحصر به فردی دارد که قابل جعل، حذف یا کپی‌برداری نیست."
    },
    {
      question: "اگر محصولی مرجوع شود، وجه چگونه بازگشت داده می‌شود؟",
      answer: "با استفاده از قراردادهای هوشمند، وجه در حساب قرارداد قفل می‌شود. در صورت ثبت وضعیت مرجوعی، سیستم به صورت خودکار موجودی تامین‌کننده را بررسی کرده و مبلغ را به حساب مشتری بازمی‌گرداند."
    },
    {
      question: "داده‌های ثبت شده در کجا ذخیره می‌شوند؟",
      answer: "تاریخچه تراکنش‌ها و مالکیت روی شبکه بلاکچین اتریوم و مستندات سنگین (مثل تصاویر یا گواهی‌های سلامت) روی سیستم توزیع‌شده IPFS ذخیره می‌شوند تا امنیت کامل حفظ شود."
    }
  ];

  const toggleFAQ = (index) => {
    setActiveIndex(activeIndex === index ? null : index);
  };

  return (
    <div className="faqPageWrapper">
      <Header />
      <div className="faqContent">
        <div className="faqHeader">
          <h1>سوالات <span className="highlight">متداول</span></h1>
          <p>پاسخ به رایج‌ترین سوالات درباره سیستم زنجیره تأمین بلاکچینی</p>
        </div>

        <div className="faqList">
          {faqs.map((faq, index) => (
            <div 
              key={index} 
              className={`faqItem ${activeIndex === index ? 'active' : ''}`}
              onClick={() => toggleFAQ(index)}
            >
              <div className="faqQuestion">
                <h3>{faq.question}</h3>
                <span className="arrow">{activeIndex === index ? '−' : '+'}</span>
              </div>
              <div className="faqAnswer">
                <p>{faq.answer}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default FAQPage;