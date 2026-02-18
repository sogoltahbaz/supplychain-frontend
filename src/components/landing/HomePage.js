import React from 'react';
import Header from './Header';
import HeroSection from './HeroSection';
import StatsSection from './StatsSection';
import SmartFeatures from './SmartFeatures';
import UserRoles from './UserRoles';
import Footer from './Footer';
import IPFSSection from './IPFSSection';
import Comparison from './Comparison';
import ProductLifecycle from './ProductLifecycle';
import EthPriceBanner from './EthPriceBanner';
import '../../assets/styles/HomePage.css';

const HomePage = () => {
  return (
  <div className="homePage">
    <Header />
    <HeroSection />
    <StatsSection />
    <EthPriceBanner />
    <ProductLifecycle />
    <SmartFeatures />
    <IPFSSection />
    <Comparison /> 
    <UserRoles />
    <Footer />
  </div>
  );
};

export default HomePage;
