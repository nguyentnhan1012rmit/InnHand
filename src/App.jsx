import React from 'react';
import CreateBoardingHouse from './CreateBoardingHouse';
import BillingCalculator from './BillingCalculator';
import InvoiceManager from './InvoiceManager'; // 👈 thêm dòng này

function App() {
  return (
    <div className="container">
      <h1 className="mt-4 mb-4">QUẢN LÝ NHÀ TRỌ ONLINE</h1>

      <CreateBoardingHouse />
      <hr />

      <BillingCalculator />
      <hr />

      <InvoiceManager /> {/* 👈 thêm dòng này */}
    </div>
  );
}

export default App;
