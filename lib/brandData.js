const { supabase } = require('./supabaseClient');

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 min
let cache = { data: null, fetchedAt: 0 };

async function loadBrandData(slug) {
  const fresh = cache.data && Date.now() - cache.fetchedAt < CACHE_TTL_MS;
  if (fresh) return cache.data;

  const { data: brand, error: brandErr } = await supabase
    .from('brands')
    .select('*')
    .eq('slug', slug)
    .single();
  if (brandErr) throw new Error(`Brand load failed: ${brandErr.message}`);

  const { data: products, error: prodErr } = await supabase
    .from('products')
    .select('*')
    .eq('brand_id', brand.id);
  if (prodErr) throw new Error(`Products load failed: ${prodErr.message}`);

  const { data: kb, error: kbErr } = await supabase
    .from('knowledge_base')
    .select('*')
    .eq('brand_id', brand.id);
  if (kbErr) throw new Error(`KB load failed: ${kbErr.message}`);

  const result = { brand, products: products || [], kb: kb || [] };
  cache = { data: result, fetchedAt: Date.now() };
  return result;
}

function invalidateCache() {
  cache = { data: null, fetchedAt: 0 };
}

module.exports = { loadBrandData, invalidateCache };
