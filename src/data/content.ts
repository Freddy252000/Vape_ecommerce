export const NICOTINE_WARNING = 'This product contains nicotine which is a highly addictive substance.';

export const faqs = [
  { group: 'Ordering', items: [
    { q: 'Who can buy from Cherry Retail?', a: 'Anyone aged 18 or over in the UK or Ireland. We check your age at the door: the courier will ask for photo ID if you look under 25 (Challenge 25).' },
    { q: 'Do I need an account?', a: 'No, you can check out as a guest. An account lets you track orders, save addresses and buy again in one tap.' },
    { q: 'Is there a limit on how many I can buy?', a: 'Yes. To keep stock fair for everyone, you can buy up to 10 of any one product per order.' },
  ] },
  { group: 'Products and compliance', items: [
    { q: 'Do you sell disposable vapes?', a: 'No. Single-use disposable vapes have been banned in the UK since 1 June 2025. We stock rechargeable, refillable ready-to-vape kits and replacement prefilled pods instead.' },
    { q: 'Are your products TPD compliant?', a: 'Yes. Nicotine e-liquids come in bottles of 10ml or less at a maximum of 20mg/ml, prefilled pods hold no more than 2ml, and every product is notified to the MHRA.' },
    { q: 'What is a shortfill?', a: 'A nicotine-free e-liquid in a larger bottle with space to add nicotine shots. It is sold without nicotine.' },
  ] },
  { group: 'Delivery and payment', items: [
    { q: 'How much is delivery?', a: 'Standard tracked delivery is £3.49 and free on orders of £25 or more. Next working day delivery is £5.99 when you order before 3 pm.' },
    { q: 'Which payment methods do you take?', a: 'This demo simulates card payments and PayPal. No real payment is taken and card numbers never leave your browser.' },
    { q: 'Can I cancel my order?', a: 'Yes, while it is still processing. Go to Orders, open the order and choose Cancel order. Paid orders are refunded automatically.' },
  ] },
];

export interface Policy { title: string; updated: string; intro: string; sections: { heading: string; body: string[] }[] }
export const policies: Record<string, Policy> = {
  delivery: { title: 'Delivery', updated: '18 November 2026', intro: 'Orders placed before 3 pm on a working day are dispatched the same day from our Leeds warehouse.', sections: [
    { heading: 'Rates', body: ['Standard tracked (2–3 working days): £3.49, free on orders of £25 or more.', 'Next working day: £5.99.'] },
    { heading: 'Age-verified delivery', body: ['Every parcel containing nicotine is delivered with an age check. The courier will ask for photo ID if the recipient appears under 25, and will return the parcel if no valid ID is shown.'] },
  ] },
  returns: { title: 'Returns', updated: '18 November 2026', intro: 'You can return unopened, sealed items within 14 days of delivery for a full refund.', sections: [
    { heading: 'Faulty items', body: ['Tell us about faulty hardware within 30 days for a replacement or refund. For hygiene reasons, e-liquids and pods can’t be returned once the seal is broken unless they arrived faulty.'] },
    { heading: 'How to return', body: ['Contact us with your order number. We’ll email a prepaid label and refund you once the return is checked.'] },
  ] },
  privacy: { title: 'Privacy', updated: '18 November 2026', intro: 'This is a demonstration store. Your account, addresses and orders are stored in the store’s database so you can track them.', sections: [
    { heading: 'What we store', body: ['Your name, email, phone number, date of birth, delivery addresses and order history.', 'Card numbers never leave your browser. We only keep the last four digits to show on your receipt.', 'Your basket, favourites and age confirmation are saved in your browser only.'] },
    { heading: 'Marketing', body: ['We only send offers if you opt in. You can turn this off at any time in your account.'] },
  ] },
  terms: { title: 'Terms of sale', updated: '18 November 2026', intro: 'Cherry Retail sells to adults aged 18 and over. By ordering you confirm you are 18 or over and that the products are for your own use.', sections: [
    { heading: 'Prices', body: ['All prices are in pounds sterling and include VAT at 20%.', 'Offer prices last while stock lasts. We may limit quantities per order.'] },
    { heading: 'Age restriction', body: ['We do not sell to anyone under 18. It is an offence to buy nicotine products on behalf of someone under 18 (proxy purchasing).'] },
  ] },
};
