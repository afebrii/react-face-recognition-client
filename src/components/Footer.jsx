import React from 'react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="py-4 mt-auto text-center text-gray-600 bg-gray-200">
      <div className="container mx-auto">
        <p>&copy; {currentYear} Sistem Absensi AI. Semua Hak Cipta Dilindungi.</p>
      </div>
    </footer>
  );
};

export default Footer;