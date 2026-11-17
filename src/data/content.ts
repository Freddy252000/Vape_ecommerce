export const NICOTINE_WARNING = 'This product contains nicotine which is a highly addictive substance.';

export const faqs = [
  { group: 'Trade accounts', items: [
    { q: 'Who can buy from Vape Wholesale?', a: 'We sell to registered retailers and businesses in the UK and Ireland. You must be 18 or over. Create a trade account with your company details to see your order history and saved delivery addresses.' },
    { q: 'How do wholesale tiers work?', a: 'Prices drop automatically as you add more of the same product: 5% off at 10 units, 10% off at 50 and 15% off at 100 or more. Tiers apply per product line and stack with one coupon code.' },
    { q: 'Is there a minimum order?', a: 'Yes. The minimum order is £50 ex VAT.' },
  ] },
  { group: 'Products and compliance', items: [
    { q: 'Do you sell disposable vapes?', a: 'No. Single-use disposable vapes have been banned in the UK since 1 June 2025. We stock rechargeable, refillable ready-to-vape kits and replacement prefilled pods instead.' },
    { q: 'Are your products TPD compliant?', a: 'Yes. Nicotine e-liquids are sold in bottles of 10ml or less at a maximum of 20mg/ml, prefilled pods hold no more than 2ml, and all products are notified to the MHRA.' },
    { q: 'What is a shortfill?', a: 'A nicotine-free e-liquid in a larger bottle with space to add nicotine shots. It is sold without nicotine.' },
  ] },
  { group: 'Delivery and payment', items: [
    { q: 'How much is delivery?', a: 'Standard tracked delivery is £6.95 ex VAT and free on orders of £150 ex VAT or more. Next working day delivery is £12.95 ex VAT when ordered before 3 pm.' },
    { q: 'Which payment methods are available?', a: 'This demo simulates card payments, PayPal, bank transfer and 30-day trade invoices. No real payment is taken and card details are never stored.' },
  ] },
];

export interface Policy { title: string; updated: string; intro: string; sections: { heading: string; body: string[] }[] }
export const policies: Record<string, Policy> = {
  delivery: { title: 'Delivery', updated: '1 November 2026', intro: 'Orders placed before 3 pm on a working day are dispatched the same day from our Leeds warehouse.', sections: [
    { heading: 'Rates', body: ['Standard tracked (2–3 working days): £6.95 ex VAT, free over £150 ex VAT.', 'Next working day: £12.95 ex VAT.'] },
    { heading: 'Age-verified delivery', body: ['All parcels containing nicotine are delivered with an age check. The courier will ask for ID if the recipient appears under 25.'] },
  ] },
  returns: { title: 'Returns', updated: '1 November 2026', intro: 'Unopened, sealed stock can be returned within 14 days of delivery.', sections: [
    { heading: 'Faulty items', body: ['Report faulty hardware within 30 days for a replacement or credit. E-liquids and pods cannot be returned once the seal is broken unless they arrived faulty.'] },
    { heading: 'How to return', body: ['Contact us with your order number. We will email a prepaid label and credit your account once the return is checked.'] },
  ] },
  privacy: { title: 'Privacy', updated: '1 November 2026', intro: 'This is a demonstration store. Everything you enter stays in your browser’s local storage.', sections: [
    { heading: 'What is stored', body: ['Your basket, favourites, trade account, addresses and orders are saved on this device only.', 'Card details entered at checkout are never stored. Only a simulated payment label is saved with the order.'] },
  ] },
  terms: { title: 'Terms of trade', updated: '1 November 2026', intro: 'Vape Wholesale sells to businesses only. By ordering you confirm you are 18 or over and buying for resale.', sections: [
    { heading: 'Prices', body: ['Prices are shown in pounds sterling excluding VAT. VAT is added at 20% at checkout.', 'Recommended retail prices (RRP) are guidance and include VAT.'] },
    { heading: 'Age restriction', body: ['We do not sell to anyone under 18. Retailers are responsible for age-verifying their own customers (Challenge 25 recommended).'] },
  ] },
};
