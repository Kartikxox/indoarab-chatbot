function buildContext({ brand, products, kb }) {
  const productLines = products.map(p => {
    const price = p.compare_at_price
      ? `Rs. ${p.price} (was Rs. ${p.compare_at_price})`
      : `Rs. ${p.price}`;
    return `- ${p.name} [${p.category || 'General'}] — ${price}. ${p.notes ? `Notes: ${p.notes}. ` : ''}${p.description || ''} Link: ${p.product_url || 'N/A'}`;
  }).join('\n');

  const kbLines = kb.map(k => `- ${k.topic}: ${k.content}`).join('\n');

  return `
BRAND: ${brand.name}
${brand.description || ''}
Contact: ${brand.contact_email || ''} ${brand.contact_phone || ''}
Website: ${brand.website_url || ''}

PRODUCTS:
${productLines || 'No products loaded.'}

POLICIES & FAQ:
${kbLines || 'No KB entries loaded.'}
`.trim();
}

module.exports = { buildContext };
